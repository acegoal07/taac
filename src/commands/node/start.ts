import { Command, ux } from '@oclif/core';
import { upOne } from 'docker-compose';

import { nameArg } from '../../args/index.js';
import { checkCluster, checkDocker } from '../../lib/checkers.js';
import Cluster from '../../lib/cluster/index.js';
import { handleClusterError } from '../../lib/errors.js';

export default class NodeStart extends Command {
   static override readonly args = {
      cluster: nameArg(),
      node: nameArg({ description: 'The name of the node' })
   };

   static override readonly description = 'Starts a stopped node';

   public async run(): Promise<void> {
      const { args } = await this.parse(NodeStart);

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

      // Check if the node is up
      if ((await cluster.nodeStatus(args.node)) === 'up') {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(ux.colorize('red', `Node ${args.node} is already running\n`));
      }

      ux.action.stop(ux.colorize('green', 'Successful'));

      // Start the node container
      ux.action.start('Starting node container');

      try {
         await upOne(args.node, { cwd: cluster.path });
      } catch (error) {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(
            ux.colorize('red', `Failed to start the node container\n${handleClusterError(error)}\n`)
         );
      }

      ux.action.stop(ux.colorize('green', 'Successful'));

      // Resume the node
      ux.action.start('Resuming node');

      try {
         await cluster.execCommand(`scontrol update NodeName=${args.node} State=RESUME`);
      } catch (error) {
         const message = handleClusterError(error);
         if (!message.includes('Invalid node state transition')) {
            ux.action.stop(ux.colorize('red', 'Failed'));
            this.error(ux.colorize('red', `Failed to resume node\n${message}\n`));
         }
      }

      // Send a success message if all succeeds
      ux.action.stop(ux.colorize('green', 'Successful'));
      this.log(ux.colorize('green', '\nNode successfully started\n'));
   }
}
