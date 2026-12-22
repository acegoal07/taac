import { Command, ux } from '@oclif/core';

import { commandArg, nameArg } from '../../args/index.js';
import { checkCluster, checkDocker } from '../../lib/checkers.js';
import Cluster from '../../lib/cluster/index.js';
import { handleClusterError } from '../../lib/errors.js';

export default class ClusterExecute extends Command {
   // eslint-disable-next-line perfectionist/sort-objects
   static override readonly args = { name: nameArg(), command: commandArg() };
   static override readonly description = "Execute a command on the cluster's login node";

   public async run(): Promise<void> {
      const { args } = await this.parse(ClusterExecute);

      this.log();

      // Check whether docker is running
      await checkDocker(this);

      // Get cluster
      const cluster = new Cluster(args.name);

      // Checks whether the cluster controller is reachable
      await checkCluster(this, cluster, {
         scope: 'controller',
         state: 'up',
         stateMessage: 'The cluster controller needs to be running to execute a command'
      });

      // Create spinner
      ux.action.start('Running command');

      // Execute command
      let commandOutput;
      try {
         commandOutput = await cluster.execCommand(args.command);
      } catch (error) {
         ux.action.stop(ux.colorize('red', 'Failed'));
         const message = handleClusterError(error);
         this.error(ux.colorize('red', `Failed to execute command\n${message}\n`));
      }

      if (commandOutput === undefined) {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(ux.colorize('red', 'Failed to execute command\n'));
      }

      // Success spinner
      ux.action.stop(ux.colorize('green', 'successful'));
      this.log();

      // Output the outcome of the command
      this.log(commandOutput.out.trim());

      // Output any errors
      if (commandOutput.err.trim().length > 0) {
         this.log(ux.colorize('yellow', `\n${commandOutput.err.trim()}`));
      }
   }
}
