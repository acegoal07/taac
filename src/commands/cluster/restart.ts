import { Command, ux } from '@oclif/core';

import { nameArg } from '../../args/index.js';
import { checkCluster, checkDocker } from '../../lib/checkers.js';
import Cluster from '../../lib/cluster/index.js';
import { handleClusterError } from '../../lib/errors.js';

export default class ClusterRestart extends Command {
   static override readonly args = { name: nameArg() };
   static override readonly description = 'Restarts a running taac cluster';

   public async run(): Promise<void> {
      const { args } = await this.parse(ClusterRestart);

      this.log();

      // Check whether docker is running
      await checkDocker(this);

      // Get the cluster
      const cluster = new Cluster(args.name);

      // Check that a cluster exists
      await checkCluster(this, cluster, {
         state: 'up',
         stateMessage: 'The cluster needs to be running to restart it'
      });

      // Stopping the cluster
      ux.action.start(`Stopping ${cluster.name}`);
      await cluster
         .stop()
         .then(() => {
            ux.action.stop(ux.colorize('green', 'Successful'));
         })
         .catch((error: unknown) => {
            ux.action.stop(ux.colorize('red', 'Failed'));
            this.error(
               ux.colorize(
                  'red',
                  `An error occurred while stopping the cluster:\n${handleClusterError(error)}\n`
               )
            );
         });

      // Start the cluster
      ux.action.start(`Starting ${cluster.name}`);
      await cluster
         .start()
         .then(() => {
            ux.action.stop(ux.colorize('green', 'Successful'));
            this.log(
               ux.colorize(
                  'green',
                  `\n${args.name} has been restarted and can now be connected to using:\ntaac ssh ${cluster.name}\n`
               ) +
                  ux.colorize(
                     'yellow',
                     'Some nodes might still be starting so might not be accessible straight away\n'
                  )
            );
         })
         .catch(async (error: unknown) => {
            try {
               await cluster.stop();
            } catch {}

            ux.action.stop(ux.colorize('red', 'Failed'));

            this.error(
               ux.colorize(
                  'red',
                  `An error occurred while starting the cluster:\n${handleClusterError(error)}\n`
               )
            );
         });
   }
}
