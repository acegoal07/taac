import { Command, ux } from '@oclif/core';
import { cp } from 'node:fs/promises';
import path from 'node:path';

import { nameArg } from '../../args/index.js';
import { checkCluster } from '../../lib/checkers.js';
import Cluster from '../../lib/cluster.js';
import { pathToCluster } from '../../lib/paths.js';

export default class ClusterExport extends Command {
   static override readonly args = { name: nameArg() };

   static override readonly description =
      'Exports the cluster information file to the current working directory';

   public async run(): Promise<void> {
      const { args } = await this.parse(ClusterExport);

      this.log();

      // Get cluster
      const cluster = new Cluster(args.name);

      // Check that cluster exists
      await checkCluster(this, cluster);

      // Copy the cluster information file
      const destination = path.join(process.cwd(), `${args.name}-cluster`);

      await cp(path.join(pathToCluster(args.name), 'cluster'), destination)
         .then(() => {
            this.log(
               ux.colorize(
                  'green',
                  `\nSuccessfully copied ${args.name} cluster information to ${destination}\n`
               )
            );
         })
         .catch(() => {
            this.log(
               ux.colorize(
                  'red',
                  `\nFailed to copy ${args.name} cluster information to ${destination}\n`
               )
            );
         });
   }
}
