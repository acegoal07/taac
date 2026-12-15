import { Command, ux } from '@oclif/core';
import { stopMany } from 'docker-compose';

import { nameArg } from '../../args/index.js';
import { checkCluster, checkDocker } from '../../lib/checkers.js';
import Cluster from '../../lib/cluster.js';
import { handleClusterError } from '../../lib/errors.js';

export default class NodeStop extends Command {
   static override readonly args = {
      cluster: nameArg(),
      node: nameArg({ description: 'The name of the node' })
   };

   static override readonly description = 'Stops a node';

   public async run(): Promise<void> {
      const { args } = await this.parse(NodeStop);

      this.log();

      // Check whether docker is running
      await checkDocker(this);

      // Get the cluster
      const cluster = new Cluster(args.cluster);

      // Check that the controller is reachable
      await checkCluster(this, cluster, { scope: 'controller', state: 'up' });

      // Check that the node exists and is running
      ux.action.start('Checking node state');

      if (!(await cluster.nodeExists(args.node))) {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(ux.colorize('red', `Could not find the node: ${args.node}`));
      }

      if ((await cluster.nodeStatus(args.node)) === 'down') {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(ux.colorize('red', `Node ${args.node} is already off`));
      }

      // Slurm renders a drained node as IDLE+DRAIN and a failed one as IDLE+FAIL
      const nodeOutput = await cluster.execCommand(`scontrol show node ${args.node}`);

      // Slurm ignores State=DOWN while a node is drained or failed, so only mark
      // the node down when its state is clean
      const shouldMarkDown =
         !(nodeOutput?.out.includes('DRAIN') ?? false) &&
         !(nodeOutput?.out.includes('FAIL') ?? false);

      ux.action.stop(ux.colorize('green', 'Successful'));

      if (shouldMarkDown) {
         // Mark the node down so sinfo reflects the outage immediately instead of
         // waiting for the controller to notice the stopped slurmd
         ux.action.start('Marking node down');

         try {
            await cluster.execCommand(
               `scontrol update NodeName=${args.node} State=DOWN Reason=taac`
            );
         } catch (error) {
            ux.action.stop(ux.colorize('red', 'Failed'));
            const message = handleClusterError(error);
            this.error(ux.colorize('red', `Failed to mark the node down.\n${message}`));
         }

         ux.action.stop(ux.colorize('green', 'Successful'));
      } else {
         this.log(
            ux.colorize(
               'yellow',
               'Node is drained or failed, skipping the State=DOWN mark as Slurm would ignore it'
            )
         );
      }

      ux.action.start('Stopping node container');

      try {
         await stopMany({ cwd: cluster.path }, args.node);
      } catch (error) {
         ux.action.stop(ux.colorize('red', 'Failed'));

         // The container is still running so undo the down mark before exiting
         try {
            await cluster.execCommand(`scontrol update NodeName=${args.node} State=RESUME`);
         } catch {
            // Best effort, the node stays recoverable with State=RESUME
         }

         const message = handleClusterError(error);
         this.error(ux.colorize('red', `Failed to stop the node container.\n${message}`));
      }

      ux.action.stop(ux.colorize('green', 'Successful'));

      this.log(
         ux.colorize(
            'green',
            `Node successfully stopped\nRun taac node:start ${args.cluster} ${args.node} to power it back on.`
         )
      );
   }
}
