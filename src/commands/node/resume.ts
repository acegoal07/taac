import { Command, ux } from '@oclif/core';

import { nameArg } from '../../args/index.js';
import { checkCluster, checkDocker } from '../../lib/checkers.js';
import Cluster from '../../lib/cluster.js';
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

      // Check that the node is available and not drained or down
      ux.action.start('Checking node state');

      if (!(await cluster.nodeExists(args.node))) {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(ux.colorize('red', `Could not find the node: ${args.node}`));
      }

      if ((await cluster.nodeStatus(args.node)) === 'down') {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(ux.colorize('red', `Node ${args.node} is down`));
      }

      // Check to see if node is already drained
      const nodeOutput = await cluster.execCommand(`scontrol show node ${args.node}`);

      if (!nodeOutput?.out.includes('DRAIN')) {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(ux.colorize('red', `Node ${args.node} is not drained`));
      }

      ux.action.stop(ux.colorize('green', 'Successful'));

      ux.action.start('Undraining node');

      let output;

      try {
         output = await cluster.execCommand(`scontrol update NodeName=${args.node}, State=RESUME`);
      } catch (error) {
         ux.action.stop(ux.colorize('red', 'Failed'));
         const message = handleClusterError(error);
         this.error(ux.colorize('red', `Failed to undrain node.\n${message}`));
      }

      if (output === undefined) {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(ux.colorize('red', 'Failed to undrain node'));
      }

      ux.action.stop(ux.colorize('green', 'Successful'));

      this.log(ux.colorize('green', 'Node successfully undrained'));
   }
}
