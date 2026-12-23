import { Command, ux } from '@oclif/core';
import { readdir } from 'node:fs/promises';
import path from 'node:path';

import { fileArg } from '../../args/index.js';
import { autostartFlag, dryRunFlag } from '../../flags/index.js';
import { checkDocker } from '../../lib/checkers.js';
import { readAndValidateCompose } from '../../lib/cluster-compose-loader.js';
import Cluster from '../../lib/cluster/index.js';
import { handleClusterError } from '../../lib/errors.js';

const composeFileNames = [
   'clustercompose.yaml',
   'clustercompose.yml',
   'cluster-compose.yaml',
   'cluster-compose.yml'
];

export default class ClusterCompose extends Command {
   static override readonly args = {
      file: fileArg({
         description:
            'The compose file path (defaults to a cluster compose file in the current directory)',
         required: false
      })
   };

   static override readonly description = 'Creates a cluster using a compose file';
   static override readonly flags = {
      autostart: autostartFlag({ default: false }),
      dryrun: dryRunFlag({ default: false })
   };

   public async run() {
      const { args, flags } = await this.parse(ClusterCompose);

      this.log();

      // Get compose file path if its available
      const composeFile =
         args.file ??
         (await readdir(process.cwd(), { withFileTypes: true }).then((entries) => {
            const file = composeFileNames
               .map((name) =>
                  entries.find((entry) => entry.isFile() && entry.name.toLowerCase() === name)
               )
               .find((entry) => entry !== undefined);

            return file ? path.resolve(file.name) : undefined;
         }));

      // If there is no provided or specified file return error
      if (!composeFile) {
         this.error(
            `No compose file was provided and none of these files were found in the current directory: ${composeFileNames.join(', ')}`
         );
      }

      // Check the compose
      ux.action.start('Checking compose');

      const clusterData = await readAndValidateCompose(composeFile).catch((error: unknown) => {
         ux.action.stop(ux.colorize('red', 'error'));
         this.error(ux.colorize('red', `An error has occurred:\n${handleClusterError(error)}`));
      });

      ux.action.stop(ux.colorize('green', 'successful'));

      // If dry run is enabled stop early and show the user how to use
      if (flags.dryrun) {
         this.log(
            ux.colorize(
               'green',
               `\nCluster configuration valid\n\nTo create this cluster run:\ntaac ${['cluster:compose', composeFile, ...(flags.autostart ? ['-a'] : [])].join(' ')}\n`
            )
         );

         this.exit(0);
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
      const createdCluster = await cluster.create(clusterData);
      if (createdCluster.success) {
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
               try {
                  await cluster.stop();
               } catch {}

               ux.action.stop(ux.colorize('red', 'Failed'));

               this.error(
                  ux.colorize(
                     'red',
                     `An error occurred while starting the cluster:\n${handleClusterError(error)}`
                  )
               );
            });
      } else {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(
            ux.colorize(
               'red',
               `Failed to create a cluster:\n${handleClusterError(createdCluster.error)}`
            )
         );
      }
   }
}
