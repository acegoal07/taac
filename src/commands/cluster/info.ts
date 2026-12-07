import { Command, ux } from '@oclif/core';
import Table from 'cli-table3';

import { nameArg } from '../../args/index.js';
import { formatFlag } from '../../flags/index.js';
import Cluster from '../../lib/cluster.js';

export default class ClusterInfo extends Command {
   static override readonly args = { name: nameArg() };

   static override readonly description = 'Gets info about a taac cluster';

   static override readonly flags = {
      format: formatFlag({ default: 'table' })
   };

   public async run(): Promise<void> {
      const { args, flags } = await this.parse(ClusterInfo);

      // Get the cluster
      const cluster = new Cluster(args.name);

      // Check that a cluster exists
      if (!cluster.exists()) {
         this.error('A cluster with that name could not be found');
      }

      const json = cluster.readInfo();

      const isLive = await cluster.isUp();

      const { path } = cluster;

      if (!json) {
         this.error('Could not retrieve cluster information');
      }

      const live = isLive ? ux.colorize('green', 'Yes') : ux.colorize('red', 'No');
      const database = json.database ? ux.colorize('green', 'Yes') : ux.colorize('red', 'No');

      // Raw json output
      if (flags.format === 'json') {
         this.log(
            JSON.stringify(
               {
                  accountingDatabase: json.database,
                  commands: json.commands,
                  live: isLive,
                  module: json.module,
                  name: json.name,
                  nodes: json.nodes,
                  packages: json.packages,
                  partitions: json.partitions,
                  path,
                  port: json.port
               },
               null,
               2
            )
         );

         return;
      }

      const info: Array<Array<number | string>> = [
         ['Name', json.name],
         ['Module', json.module],
         ['Accounting Database', database],
         ['Port', json.port],
         ['Path', path],
         ['Live', live]
      ];

      // Concise list output
      if (flags.format === 'list') {
         for (const [key, value] of info) {
            this.log(`${ux.colorize('cyan', `${key}:`)} ${value}`);
         }

         this.log(`${ux.colorize('cyan', 'Commands:')} ${json.commands.join(', ') || 'None'}`);
         this.log(`${ux.colorize('cyan', 'Packages:')} ${json.packages.join(', ') || 'None'}`);
         this.log(ux.colorize('cyan', 'Nodes:'));

         for (const node of json.nodes) {
            this.log(
               `  ${node.prefix}: ${node.count} node(s), ${node.cpus} cpu(s), ${node.memory} MB`
            );
         }

         this.log(ux.colorize('cyan', 'Partitions:'));

         for (const partition of json.partitions) {
            this.log(`  ${partition.name}: ${partition.nodes.join(', ') || 'None'}`);
         }

         return;
      }

      // Cluster details
      const details = new Table({
         head: [ux.colorize('cyan', 'Property'), ux.colorize('cyan', 'Value')],
         style: {
            border: ['grey'],
            head: ['cyan']
         }
      });

      details.push(...info);

      this.log(ux.colorize('cyan', `Cluster Details: ${json.name}`));
      this.log(details.toString());

      // Commands
      const commands = new Table({
         head: [ux.colorize('cyan', 'Commands')],
         style: {
            border: ['grey'],
            head: ['cyan']
         }
      });

      if (json.commands.length > 0) {
         for (const command of json.commands) {
            commands.push([command]);
         }
      } else {
         commands.push(['No commands specified']);
      }

      this.log(`\n${ux.colorize('cyan', 'Commands')}`);
      this.log(commands.toString());

      // Packages
      const packages = new Table({
         head: [ux.colorize('cyan', 'Packages')],
         style: {
            border: ['grey'],
            head: ['cyan']
         }
      });

      if (json.packages.length > 0) {
         for (const pkg of json.packages) {
            packages.push([pkg]);
         }
      } else {
         packages.push(['No packages pre-installed']);
      }

      this.log(`\n${ux.colorize('cyan', 'Packages')}`);
      this.log(packages.toString());

      // Nodes
      const nodes = new Table({
         head: [
            ux.colorize('cyan', 'Prefix'),
            ux.colorize('cyan', 'Count'),
            ux.colorize('cyan', 'CPUs'),
            ux.colorize('cyan', 'Memory')
         ],
         style: {
            border: ['grey'],
            head: ['cyan']
         }
      });

      for (const node of json.nodes) {
         nodes.push([node.prefix, node.count, node.cpus, node.memory]);
      }

      this.log(`\n${ux.colorize('cyan', 'Nodes')}`);
      this.log(nodes.toString());

      // Partitions
      const partitions = new Table({
         head: [ux.colorize('cyan', 'Name'), ux.colorize('cyan', 'Nodes')],
         style: {
            border: ['grey'],
            head: ['cyan']
         }
      });

      for (const partition of json.partitions) {
         partitions.push([partition.name, partition.nodes.join(', ') || 'None']);
      }

      this.log(`\n${ux.colorize('cyan', 'Partitions')}`);
      this.log(partitions.toString());
   }
}
