import { Command, ux } from '@oclif/core';

import {
   commandsFlag,
   cpusFlag,
   databaseFlag,
   memoryFlag,
   moduleFlag,
   nameFlag,
   nodesFlag,
   packagesFlag,
   portFlag
} from '../../flags/index.js';
import { clusterOptions } from '../../lib/cluster-options.js';
import Cluster from '../../lib/cluster.js';
import { createNodeName } from '../../lib/util.js';

export default class ClusterCreate extends Command {
   static override readonly description = 'Creates a clusters using the flags provided';
   static override readonly flags = {
      commands: commandsFlag({
         default: []
      }),
      cpus: cpusFlag({
         default: clusterOptions.defaults.node.cpus,
         min: clusterOptions.min.partition.cpus
      }),
      database: databaseFlag({
         default: false
      }),
      memory: memoryFlag({
         default: clusterOptions.defaults.node.memory,
         min: clusterOptions.min.partition.memory
      }),
      module: moduleFlag({
         default: clusterOptions.defaults.module,
         options: clusterOptions.choices.module
      }),
      name: nameFlag({
         default: clusterOptions.defaults.name
      }),
      nodes: nodesFlag({
         default: clusterOptions.defaults.node.count,
         min: clusterOptions.min.partition.count
      }),
      packages: packagesFlag({
         default: []
      }),
      port: portFlag({
         default: clusterOptions.defaults.port,
         max: clusterOptions.max.port,
         min: clusterOptions.min.port
      })
   };

   public async run(): Promise<void> {
      const { flags } = await this.parse(ClusterCreate);

      // Get cluster
      const cluster = new Cluster(flags.name);

      // Check if the cluster already exists
      if (cluster.exists()) {
         this.error(ux.colorize('red', 'A cluster with that name already exists'));
      }

      this.log();

      // Create spinner
      ux.action.start('Creating cluster');

      // Create cluster
      if (
         await cluster.create({
            commands: flags.commands,
            database: flags.database,
            module: flags.module,
            name: flags.name,
            nodes: [{ count: flags.nodes, cpus: flags.cpus, memory: flags.memory, prefix: 'node' }],
            packages: flags.packages,
            partitions: [
               {
                  default: true,
                  name: clusterOptions.defaults.partition.name,
                  nodes: Array.from({ length: flags.nodes }, (_, i) =>
                     createNodeName(i + 1, clusterOptions.defaults.node.prefix)
                  )
               }
            ],
            port: flags.port
         })
      ) {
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
