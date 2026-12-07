import { Command, ux } from '@oclif/core';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import z from 'zod';

import { fileArg } from '../../args/index.js';
import { type ClusterData, clusterSchema } from '../../lib/cluster-schema.js';
import Cluster, { type ClusterOptions } from '../../lib/cluster.js';

export default class ClusterCompose extends Command {
   static override readonly args = { file: fileArg() };
   static override readonly description = 'Creates a cluster using the compose file provided';

   public async run() {
      const { args } = await this.parse(ClusterCompose);

      ux.action.start('Checking compose');

      let clusterData: ClusterData;

      try {
         const file = readFileSync(path.join(process.cwd(), args.file), 'utf8');

         const contents: unknown = parse(file);

         const result = clusterSchema.safeParse(contents);

         if (!result.success) {
            this.error(z.prettifyError(result.error));
         }

         clusterData = result.data;
      } catch (error) {
         if (error instanceof z.ZodError) {
            this.error(z.prettifyError(error));
         }

         this.error('Could not read or parse compose file');
      }

      this.log(JSON.stringify(clusterData));

      ux.action.stop(ux.colorize('green', 'successful'));

      // Create spinner
      this.log();
      ux.action.start('Creating cluster');

      const cluster = new Cluster(clusterData.name);

      const formattedData: ClusterOptions = {
         commands: clusterData.commands,
         database: clusterData.database,
         module: clusterData.module,
         name: clusterData.name,
         nodes: clusterData.nodes.flatMap((node) => {
            const nodes = [];
            for (let i = 0; i < node.count; i++) {
               nodes.push({ cpus: node.cpus, memory: node.memory });
            }

            return nodes;
         }),
         packages: clusterData.packages,
         port: clusterData.port
      };

      return;

      // Create cluster
      if (await cluster.create(formattedData)) {
         // Success spinner
         ux.action.stop(ux.colorize('green', 'successful'));

         // Show cluster information
         this.log(
            ux.colorize(
               'green',
               `\nThe ${cluster.name} cluster has been saved to:\n${cluster.path}\n\nYou can now start up the cluster using:\ntaac cluster:start ${cluster.name}\n`
            )
         );
      } else {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(ux.colorize('red', 'Failed to create a cluster'));
      }
   }
}
