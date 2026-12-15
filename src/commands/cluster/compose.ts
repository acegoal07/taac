import { Command, ux } from '@oclif/core';

import { fileArg } from '../../args/index.js';
import { autostartFlag, dryRunFlag } from '../../flags/index.js';
import Cluster from '../../lib/cluster.js';
import { readAndValidateCompose, validateClusterData } from '../../lib/compose-validators.js';
import { handleClusterError } from '../../lib/errors.js';
import { checkDocker } from '../../lib/checkers.js';

export default class ClusterCompose extends Command {
   static override readonly args = { file: fileArg() };
   static override readonly description = 'Creates a cluster using the compose file provided';
   static override readonly flags = {
      autostart: autostartFlag({ default: false }),
      dryrun: dryRunFlag({ default: false })
   };

   public async run() {
      const { args, flags } = await this.parse(ClusterCompose);

      this.log();

      // Check the compose
      ux.action.start('Checking compose');

      const clusterData = await readAndValidateCompose(args.file).catch((error: unknown) => {
         ux.action.stop(ux.colorize('red', 'error'));
         if (error instanceof Error) {
            this.error(ux.colorize('red', error.message));
         } else {
            this.error(ux.colorize('red', 'An unknown error occurred'));
         }
      });

      // Make sure the cluster data is valid
      const valid = validateClusterData(clusterData);

      if (!valid.valid) {
         ux.action.stop(ux.colorize('red', 'error'));
         this.error(ux.colorize('red', valid.reason ?? 'Unknown error'));
      }

      ux.action.stop(ux.colorize('green', 'successful'));

      // If dry run is enabled stop early and show the user how to use
      if (flags.dryrun) {
         const newCommand = this.argv
            .filter((value) => value !== '--dryrun' && value !== '-D')
            .join(' ');
         this.log(
            ux.colorize(
               'green',
               `\nCluster configuration valid\n\nTo create this cluster run:\ntaac cluster:compose ${newCommand}\n`
            )
         );
         this.exit();
      }

      // Create the cluster
      ux.action.start('Creating cluster');

      // Get cluster
      const cluster = new Cluster(clusterData.name);

      // Check if the cluster already exists
      if (cluster.exists()) {
         this.error(ux.colorize('red', 'A cluster with that name already exists'));
      }

      // Create cluster
      if (await cluster.create(clusterData)) {
         // Success spinner
         ux.action.stop(ux.colorize('green', 'successful'));

         // Show cluster information
         this.log(
            ux.colorize(
               'green',
               `\nThe ${cluster.name} cluster has been saved to:\n${cluster.path}`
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

         // Check whether docker is running
         await checkDocker(this);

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
               await cluster.stop();

               ux.action.stop(ux.colorize('red', 'Failed'));

               this.error(
                  ux.colorize(
                     'red',
                     `\nAn error occurred while starting the cluster:\n${handleClusterError(error)}`
                  )
               );
            });
      } else {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(ux.colorize('red', 'Failed to create a cluster'));
      }
   }
}
