import { Command, ux } from '@oclif/core';
import Table from 'cli-table3';

import { nameArg } from '../../args/index.js';
import { formatFlag } from '../../flags/index.js';
import { checkCluster } from '../../lib/checkers.js';
import Cluster from '../../lib/cluster.js';

export default class InfoIndex extends Command {
   static override readonly args = { name: nameArg() };
   static override readonly description = "Get's info about a taac cluster";
   static override readonly flags = {
      format: formatFlag({ default: 'table', options: ['table', 'json', 'list'] })
   };

   public async run(): Promise<void> {
      const { args, flags } = await this.parse(InfoIndex);

      this.log();

      // Get the cluster
      const cluster = new Cluster(args.name);

      // Check that a cluster exists
      await checkCluster(this, cluster);

      // Get the cluster information
      const json = cluster.dumpInfo();

      // Get cluster metadata
      const metadata = await cluster.readMetadata();

      if (!json) {
         this.error('Could not retrieve cluster information');
      }

      // Cluster information
      const isLive = await cluster.isUp();
      const live = isLive ? ux.colorize('green', 'Yes') : ux.colorize('red', 'No');
      const database = json.database ? ux.colorize('green', 'Yes') : ux.colorize('red', 'No');
      const { path } = cluster;

      // Information array
      const info: Array<Array<number | string>> = [
         ['Name', json.name],
         ['Module', json.module],
         ['Accounting Database', database],
         ['Port', json.port],
         ['Path', path],
         ['Created', metadata.createdAt.toLocaleString()],
         ['Last Started', metadata.lastStarted ? metadata.lastStarted.toLocaleString() : 'Never'],
         ['Times Launched', metadata.timesLaunched],
         [
            'Users',
            json.users.map((user) => `${user.username}${user.sudo ? '<sudo>' : ''}`).join(' | ')
         ],
         ['Live', live]
      ];

      this.log();

      switch (flags.format) {
         // Raw json output
         case 'json': {
            this.log(
               JSON.stringify(
                  {
                     accountingDatabase: json.database,
                     commands: json.commands,
                     createdAt: metadata.createdAt,
                     lastStarted: metadata.lastStarted,
                     live: isLive,
                     module: json.module,
                     name: json.name,
                     nodes: json.nodes,
                     packages: json.packages,
                     partitions: json.partitions,
                     path,
                     port: json.port,
                     timesLaunched: metadata.timesLaunched,
                     users: json.users
                  },
                  null,
                  2
               )
            );

            return this.exit(0);
         }

         // Concise list output
         case 'list': {
            for (const [key, value] of info) {
               this.log(`${ux.colorize('cyan', `${key}:`)} ${value}`);
            }

            this.log(`${ux.colorize('cyan', 'Commands:')} ${json.commands.join(', ') || 'None'}`);
            this.log(`${ux.colorize('cyan', 'Packages:')} ${json.packages.join(', ') || 'None'}`);
            this.log(
               `${ux.colorize('cyan', 'Nodes:')}\n${json.nodes
                  .map(
                     (node) =>
                        ' '.repeat(3) +
                        node.prefix +
                        ': ' +
                        node.count +
                        ' node(s), ' +
                        node.cpus +
                        ' cpu(s), ' +
                        node.memory +
                        ' MB'
                  )
                  .join('\n')}`
            );
            this.log(
               `${ux.colorize('cyan', 'Partitions:')}\n${json.partitions
                  .map(
                     (partition) =>
                        ' '.repeat(3) +
                        partition.name +
                        ': ' +
                        (partition.nodes.join(', ') || 'None')
                  )
                  .join('\n')}`
            );

            return this.exit(0);
         }

         // Table output
         default: {
            // Cluster details
            const details = new Table({
               head: [ux.colorize('cyan', 'Property'), ux.colorize('cyan', 'Value')],
               style: {
                  border: ['grey'],
                  head: ['cyan']
               }
            });

            details.push(...info);
            this.log(`${ux.colorize('cyan', 'Cluster Details\n')}${details.toString()}`);

            // Commands
            const commands = new Table({
               head: [ux.colorize('cyan', 'Commands')],
               style: {
                  border: ['grey'],
                  head: ['cyan']
               }
            });

            commands.push(json.commands.length === 0 ? ['No commands specified'] : json.commands);
            this.log(`\n${ux.colorize('cyan', 'Commands\n')}${commands.toString()}`);

            // Packages
            const packages = new Table({
               head: [ux.colorize('cyan', 'Packages')],
               style: {
                  border: ['grey'],
                  head: ['cyan']
               }
            });

            packages.push(
               json.packages.length === 0 ? ['No packages pre-installed'] : json.packages
            );
            this.log(`\n${ux.colorize('cyan', 'Packages\n')}${packages.toString()}`);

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

            nodes.push(
               ...json.nodes.map(({ count, cpus, memory, prefix }) => [prefix, count, cpus, memory])
            );
            this.log(`\n${ux.colorize('cyan', 'Nodes\n')}${nodes.toString()}`);

            // Partitions
            const partitions = new Table({
               head: [ux.colorize('cyan', 'Name'), ux.colorize('cyan', 'Nodes')],
               style: {
                  border: ['grey'],
                  head: ['cyan']
               }
            });

            partitions.push(
               ...json.partitions.map((partition) => [
                  partition.name,
                  partition.nodes.join(', ') || 'None'
               ])
            );
            this.log(`\n${ux.colorize('cyan', 'Partitions\n')}${partitions.toString()}`);

            // Users
            const users = new Table({
               head: [ux.colorize('cyan', 'Username'), ux.colorize('cyan', 'Sudo')],
               style: {
                  border: ['grey'],
                  head: ['cyan']
               }
            });

            users.push(
               ...json.users.map((user) => [
                  user.username,
                  user.sudo ? ux.colorize('green', 'Yes') : ux.colorize('red', 'No')
               ])
            );
            this.log(`\n${ux.colorize('cyan', 'Users\n')}${users.toString()}`);

            return this.exit(0);
         }
      }
   }
}
