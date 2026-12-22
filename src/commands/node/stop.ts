import { Command, ux } from '@oclif/core';
import { stopMany } from 'docker-compose';

import { nameArg } from '../../args/index.js';
import { checkCluster, checkDocker } from '../../lib/checkers.js';
import Cluster from '../../lib/cluster/index.js';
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

      ux.action.start('Checking node state');

      // Check if the node exists
      if (!(await cluster.nodeExists(args.node))) {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(ux.colorize('red', `Could not find the node: ${args.node}\n`));
      }

      // Check if the node is down
      if ((await cluster.nodeStatus(args.node)) === 'down') {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(ux.colorize('red', `Node ${args.node} is already off\n`));
      }

      ux.action.stop(ux.colorize('green', 'Successful'));

      // Mark the node as down if it has a clean state
      const nodeInfo = await cluster.execCommand(`scontrol show node ${args.node}`);

      if (['DRAIN', 'FAIL'].every((status) => !nodeInfo?.out.includes(status))) {
         ux.action.start('Marking node down');
         try {
            await cluster.execCommand(
               `scontrol update NodeName=${args.node} State=DOWN Reason=taac`
            );
         } catch (error) {
            ux.action.stop(ux.colorize('red', 'Failed'));
            this.error(
               ux.colorize('red', `Failed to mark the node down.\n${handleClusterError(error)}\n`)
            );
         }

         ux.action.stop(ux.colorize('green', 'Successful'));
      } else {
         this.log(
            ux.colorize(
               'yellow',
               '\nNode is drained or failed, skipping the State=DOWN mark as Slurm would ignore it\n'
            )
         );
      }

      // Stop the node
      ux.action.start('Stopping node container');

      try {
         await stopMany({ cwd: cluster.path }, args.node);
      } catch (error) {
         ux.action.stop(ux.colorize('red', 'Failed'));
         try {
            await cluster.execCommand(`scontrol update NodeName=${args.node} State=RESUME`);
         } catch {
            // Best effort, the node stays recoverable with State=RESUME
         }

         this.error(
            ux.colorize('red', `Failed to stop the node container.\n${handleClusterError(error)}\n`)
         );
      }

      // Send a success message if all succeeds
      ux.action.stop(ux.colorize('green', 'Successful'));
      this.log(
         ux.colorize(
            'green',
            `\nNode successfully stopped\nRun taac node:start ${args.cluster} ${args.node} to power it back on\n`
         )
      );
   }
}
