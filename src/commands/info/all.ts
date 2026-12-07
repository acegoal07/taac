import { Command, ux } from '@oclif/core';
import Table from 'cli-table3';
import { existsSync, readdirSync } from 'node:fs';

import { stateFlag } from '../../flags/index.js';
import Cluster from '../../lib/cluster.js';
import { pathToCluster } from '../../lib/paths.js';

export default class InfoAll extends Command {
   static override readonly description = 'Lists all taac clusters that have been created';

   static override readonly flags = {
      state: stateFlag({
         options: ['up', 'down']
      })
   };

   public async run(): Promise<void> {
      const { flags } = await this.parse(InfoAll);

      // Cluster dir path
      const clustersDir = pathToCluster();

      // Check that the dir exists
      if (!existsSync(clustersDir)) {
         this.log(ux.colorize('green', '\nNo clusters exist\n'));
         this.exit(0);
      }

      this.log();

      // Show a spinner while information its collected
      ux.action.start('Collecting cluster information');

      // Read the clusters dir and filter out non folders
      const clusterNames = readdirSync(clustersDir, { withFileTypes: true })
         .filter((entry) => entry.isDirectory())
         .map((entry) => entry.name);

      // Makes sure there is at least one cluster
      if (clusterNames.length === 0) {
         ux.action.stop(ux.colorize('green', 'Successful'));
         this.log(ux.colorize('green', '\nNo clusters exist\n'));
         this.exit(0);
      }

      // Create table layout
      const table = new Table({
         head: [
            ux.colorize('cyan', 'Name'),
            ux.colorize('cyan', 'Up'),
            ux.colorize('cyan', 'Database'),
            ux.colorize('cyan', 'Module'),
            ux.colorize('cyan', 'Port'),
            ux.colorize('cyan', 'Packages')
         ]
      });

      // Add information to table
      const rows = await Promise.all(
         clusterNames.map(async (name) => {
            const cluster = new Cluster(name);

            // Make sure cluster exists
            if (!cluster.exists()) {
               return;
            }

            // Get cluster information
            const clusterInfo = cluster.dumpInfo();

            // Make sure there is cluster information
            if (!clusterInfo) {
               return;
            }

            const isUp = await cluster.isUp();
            if (flags.state !== undefined && flags.state !== (isUp ? 'up' : 'down')) {
               return;
            }

            // Add it to the table
            return [
               cluster.name,
               isUp ? ux.colorize('green', 'Yes') : ux.colorize('red', 'No'),
               clusterInfo.database ? ux.colorize('green', 'Yes') : ux.colorize('red', 'No'),
               clusterInfo.module,
               clusterInfo.port,
               clusterInfo.packages.join(', ')
            ];
         })
      );

      // Add rows to table
      table.push(...rows.filter((row): row is Array<number | string> => row !== undefined));

      // Check that there is information
      if (table.length === 0) {
         ux.action.stop(ux.colorize('green', 'Successful'));
         this.log(ux.colorize('green', '\nNo clusters exist\n'));
         this.exit(0);
      }

      // Visualise the information
      ux.action.stop(ux.colorize('green', 'Successful'));
      this.log(`\n${table.toString()}\n`);
   }
}
