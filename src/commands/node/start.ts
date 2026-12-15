import { Command, ux } from '@oclif/core';
import { upOne } from 'docker-compose';

import { nameArg } from '../../args/index.js';
import { checkCluster, checkDocker } from '../../lib/checkers.js';
import Cluster from '../../lib/cluster.js';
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

      // Check that the node exists and is stopped
      ux.action.start('Checking node state');

      if (!(await cluster.nodeExists(args.node))) {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(ux.colorize('red', `Could not find the node: ${args.node}`));
      }

      if ((await cluster.nodeStatus(args.node)) === 'up') {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(ux.colorize('red', `Node ${args.node} is already running`));
      }

      ux.action.stop(ux.colorize('green', 'Successful'));

      ux.action.start('Starting node container');

      try {
         await upOne(args.node, { cwd: cluster.path });
      } catch (error) {
         ux.action.stop(ux.colorize('red', 'Failed'));
         const message = handleClusterError(error);
         this.error(ux.colorize('red', `Failed to start the node container.\n${message}`));
      }

      ux.action.stop(ux.colorize('green', 'Successful'));

      ux.action.start('Resuming node');

      try {
         await cluster.execCommand(`scontrol update NodeName=${args.node} State=RESUME`);
      } catch (error) {
         const message = handleClusterError(error);

         // The controller rejects State=RESUME when re-registration already
         // returned the node to service, that is a success, anything else is not
         if (!message.includes('Invalid node state transition')) {
            ux.action.stop(ux.colorize('red', 'Failed'));
            this.error(ux.colorize('red', `Failed to resume node.\n${message}`));
         }
      }

      ux.action.stop(ux.colorize('green', 'Successful'));

      this.log(ux.colorize('green', 'Node successfully started'));
   }
}
