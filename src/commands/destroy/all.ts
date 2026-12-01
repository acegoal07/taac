import { Command, ux } from '@oclif/core';
import { existsSync, statSync } from 'node:fs';
import { readdir } from 'node:fs/promises';
import path from 'node:path';

import { preserveFlag } from '../../flags/preserve.js';
import Cluster from '../../lib/cluster.js';
import { pathToCluster } from '../../lib/paths.js';
import { dockerUp } from '../../lib/util.js';

export default class DestroyAll extends Command {
   static override readonly description =
      'Destroys all the docker clusters that have been created using the tool';

   static override readonly flags = { preserve: preserveFlag() };

   public async run(): Promise<void> {
      const { flags } = await this.parse(DestroyAll);

      // Check whether docker is running
      this.log();
      ux.action.start('Checking docker');

      if (!(await dockerUp())) {
         ux.action.stop(ux.colorize('red', 'Down'));
         this.error(ux.colorize('red', 'Docker needs to be running'));
      }

      ux.action.stop(ux.colorize('green', 'Running'));

      // Get the path to the cluster folder
      const clustersDir = pathToCluster();

      // Check to see if the cluster dir exists
      if (!existsSync(clustersDir)) {
         this.error(ux.colorize('yellow', 'No clusters exists'));
      }

      // Read the clusters dir and filter out non folders
      const clusters = (await readdir(clustersDir))
         .map((cluster) => path.join(clustersDir, cluster))
         .filter((cluster) => statSync(cluster).isDirectory())
         .map((cluster) => path.basename(cluster));

      // Handle deleting the containers and removing their files
      ux.action.start('Removing clusters');
      await Promise.all(
         clusters.map(async (name) => {
            await new Cluster(name).destroy(flags.preserve);
         })
      ).then(() => {
         ux.action.stop(ux.colorize('green', 'Successful'));
         this.log(
            ux.colorize(
               'green',
               `\nRemoved ${clusters.length} ${clusters.length > 1 ? 'clusters' : 'cluster'}\n`
            )
         );
      });
   }
}
