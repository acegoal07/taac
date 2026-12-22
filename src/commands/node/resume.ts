import { Command, ux } from '@oclif/core';

import { nameArg } from '../../args/index.js';
import { checkCluster, checkDocker } from '../../lib/checkers.js';
import Cluster from '../../lib/cluster/index.js';
import { handleClusterError } from '../../lib/errors.js';

export default class NodeResume extends Command {
   static override readonly args = {
      cluster: nameArg(),
      node: nameArg({ description: 'The name of the node' })
   };

   static override readonly description = 'Resumes a drained node';
   public async run(): Promise<void> {
      const { args } = await this.parse(NodeResume);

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
         this.error(ux.colorize('red', `Node ${args.node} is down\n`));
      }

      // Check to see if node is already drained
      if (!(await cluster.execCommand(`scontrol show node ${args.node}`))?.out.includes('DRAIN')) {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(ux.colorize('red', `Node ${args.node} is not drained\n`));
      }

      ux.action.stop(ux.colorize('green', 'Successful'));

      // Undrain the node
      ux.action.start('Undraining node');

      let output;
      try {
         output = await cluster.execCommand(`scontrol update NodeName=${args.node}, State=RESUME`);
      } catch (error) {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(ux.colorize('red', `Failed to undrain node\n${handleClusterError(error)}\n`));
      }

      // If no output return an error
      if (output === undefined) {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(ux.colorize('red', 'Failed to undrain node\n'));
      }

      // Send a success message if all succeeds
      ux.action.stop(ux.colorize('green', 'Successful'));
      this.log(ux.colorize('green', '\nNode successfully undrained\n'));
   }
}
