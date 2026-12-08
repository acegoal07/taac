import { Command, ux } from '@oclif/core';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import yaml from 'yaml';

import { nameArg } from '../../args/index.js';
import { formatFlag } from '../../flags/index.js';
import { checkCluster } from '../../lib/checkers.js';
import Cluster from '../../lib/cluster.js';

export default class ClusterExport extends Command {
   static override readonly args = { name: nameArg() };
   static override readonly description =
      'Exports the cluster information file to the current working directory';

   static override readonly flags = {
      format: formatFlag({ default: 'json', options: ['yaml', 'json'] })
   };

   public async run(): Promise<void> {
      const { args, flags } = await this.parse(ClusterExport);

      this.log();

      // Get cluster
      const cluster = new Cluster(args.name);

      // Check that cluster exists
      await checkCluster(this, cluster);

      // Copy the cluster information file
      const clusterInfo = cluster.dumpInfo();

      // Get the destination
      const destination = path.join(
         process.cwd(),
         `${args.name}-cluster.${flags.format === 'yaml' ? 'yaml' : 'json'}`
      );

      // Write information to destination file
      await writeFile(
         destination,
         flags.format === 'yaml'
            ? yaml.stringify(clusterInfo)
            : JSON.stringify(clusterInfo, null, 2)
      )
         .then(() => {
            this.log(
               ux.colorize(
                  'green',
                  `\nSuccessfully copied ${args.name} cluster information to:\n${destination}\n`
               )
            );
         })
         .catch(() => {
            this.log(
               ux.colorize(
                  'red',
                  `\nFailed to copy ${args.name} cluster information to:\n${destination}\n`
               )
            );
         });
   }
}
