import { Command, ux } from '@oclif/core';

import { nameArg } from '../../args/index.js';
import { autostartFlag } from '../../flags/index.js';
import { checkCluster, checkDocker } from '../../lib/checkers.js';
import Cluster from '../../lib/cluster/index.js';
import { handleClusterError } from '../../lib/errors.js';

export default class ClusterRecreate extends Command {
   static override readonly args = { name: nameArg() };
   static override readonly description = 'Completely recreates the files for the cluster';
   static override readonly flags = { autostart: autostartFlag({ default: false }) };

   public async run(): Promise<void> {
      const { args, flags } = await this.parse(ClusterRecreate);

      this.log();

      // Check whether docker is running
      await checkDocker(this);

      // Get cluster
      const cluster = new Cluster(args.name);

      // Checks whether the cluster exists
      await checkCluster(this, cluster);

      // The dumped cluster information
      const clusterData = cluster.dumpInfo();
      const clusterMetadata = await cluster.readMetadata();

      // Make sure some information exists
      if (!clusterData) {
         this.error('Unable to retrieve the information about the cluster\n');
      }

      // Destroy and delete cluster
      ux.action.start(`Deleting the old cluster files`);
      const destroyedCluster = await cluster.destroy(false);
      if (destroyedCluster.success) {
         ux.action.stop(ux.colorize('green', 'Successful'));
      } else {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(
            `Failed to remove ${args.name} cluster files:\n${handleClusterError(destroyedCluster.error)}\n`
         );
      }

      // Create spinner
      ux.action.start('Creating cluster');

      // Create cluster
      const createdCluster = await cluster.create(clusterData);
      if (createdCluster.success) {
         // Restore metadata
         await cluster.writeMetadata(clusterMetadata);

         // Success spinner
         ux.action.stop(ux.colorize('green', 'successful'));

         // Show cluster information
         this.log(
            ux.colorize(
               'green',
               `\nThe ${cluster.name} cluster has been recreated and saved to:\n${cluster.path}`
            )
         );

         // Show how to start if autostart isn't enabled
         if (!flags.autostart) {
            this.log(
               ux.colorize(
                  'green',
                  `\nYou can now start up the cluster using:\ntaac cluster:start ${cluster.name}\n`
               )
            );

            this.exit(0);
         }

         // Start the cluster if autostart is enabled
         ux.action.start(`Starting ${cluster.name}`);

         this.log(
            ux.colorize(
               'yellow',
               '\nIf this is your first time starting the cluster\nit can take a while to create the image so be patient\n'
            )
         );

         await cluster
            .start()
            .then(() => {
               ux.action.stop(ux.colorize('green', 'Successful'));
               this.log(
                  ux.colorize(
                     'green',
                     `\n${cluster.name} has been started and can now be connected to using:\ntaac ssh ${cluster.name}\n`
                  ) +
                     ux.colorize(
                        'yellow',
                        '\nSome nodes might still be starting so might not be accessible straight away\n'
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
      } else {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(
            ux.colorize(
               'red',
               `Failed to create a cluster:\n${handleClusterError(createdCluster.error)}\n`
            )
         );
      }
   }
}
