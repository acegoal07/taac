import { Command, ux } from '@oclif/core';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import z from 'zod';

import { fileArg } from '../../args/index.js';
import { autostartFlag } from '../../flags/index.js';
import { type ClusterData, clusterSchema } from '../../lib/cluster-schema.js';
import Cluster from '../../lib/cluster.js';
import { handleClusterError } from '../../lib/errors.js';

export default class ClusterCompose extends Command {
   static override readonly args = { file: fileArg() };
   static override readonly description = 'Creates a cluster using the compose file provided';

   static override readonly flags = { autostart: autostartFlag({ default: false }) };

   public async run() {
      const { args, flags } = await this.parse(ClusterCompose);

      this.log();

      // Check the compose
      ux.action.start('Checking compose');

      let clusterData: ClusterData;

      try {
         const file = await readFile(path.resolve(args.file), 'utf8');
         const result = clusterSchema.safeParse(parseYaml(file));

         if (!result.success) {
            ux.action.stop(ux.colorize('red', 'Failed'));
            this.error(z.prettifyError(result.error));
         }

         clusterData = result.data;
      } catch (error) {
         ux.action.stop(ux.colorize('red', 'Failed'));
         console.log(error);

         if (error instanceof z.ZodError) {
            this.error(z.prettifyError(error));
         }

         this.error('Could not read or parse compose file');
      }

      ux.action.stop(ux.colorize('green', 'successful'));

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
                  `\n\nYou can now start up the cluster using:\ntaac cluster:start ${cluster.name}\n`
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
            .catch((error: unknown) => {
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
