import { Command, ux } from '@oclif/core';
import { existsSync, statSync } from 'node:fs';
import { readdir } from 'node:fs/promises';
import path from 'node:path';

import { preserveFlag } from '../../flags/preserve.js';
import { checkDocker } from '../../lib/checkers.js';
import { clusterOptions } from '../../lib/cluster-options.js';
import Cluster from '../../lib/cluster.js';
import { pathToCluster } from '../../lib/paths.js';

export default class DestroyAll extends Command {
   static override readonly description =
      'Destroys all the docker clusters that have been created using the tool';

   static override readonly flags = {
      preserve: preserveFlag({ default: clusterOptions.preserve.default })
   };

   public async run(): Promise<void> {
      const { flags } = await this.parse(DestroyAll);

      this.log();

      // Check whether docker is running
      await checkDocker(this);

      // Get the path to the cluster folder
      ux.action.start('Collecting clusters');
      const clustersDir = pathToCluster();

      // Check to see if the cluster dir exists
      if (!existsSync(clustersDir)) {
         ux.action.stop(ux.colorize('yellow', 'None found'));
         this.error(ux.colorize('yellow', 'No clusters exist'));
      }

      // Read the clusters dir and filter out non folders
      const clusters = (await readdir(clustersDir))
         .map((cluster) => path.join(clustersDir, cluster))
         .filter((cluster) => statSync(cluster).isDirectory())
         .map((cluster) => path.basename(cluster));

      ux.action.stop(ux.colorize('green', 'Complete'));

      // Handle deleting the containers and removing their files
      ux.action.start('Removing clusters');
      await Promise.all(
         clusters.map(async (name) => ({
            deleted: await new Cluster(name).destroy(flags.preserve),
            name
         }))
      ).then((results) => {
         const failed = results.filter((result) => !result.deleted);
         const succeeded = results.length - failed.length;

         if (failed.length > 0) {
            ux.action.stop(ux.colorize('red', 'Failed'));
            this.error(
               ux.colorize(
                  'red',
                  `Failed to remove ${succeeded}/${clusters.length} cluster${clusters.length > 1 ? 's' : ''}:\n${failed.map((result) => result.name).join(', ')}\n`
               )
            );
         }

         ux.action.stop(ux.colorize('green', 'Successful'));
         this.log(
            ux.colorize(
               'green',
               `\nSuccessfully removed ${clusters.length} ${clusters.length > 1 ? 'clusters' : 'cluster'}\n`
            )
         );
      });
   }
}
