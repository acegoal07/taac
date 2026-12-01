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
import Cluster from '../../lib/cluster.js';

export default class ClusterCreate extends Command {
   static override readonly description = 'Creates a clusters using the flags provided';
   static override readonly flags = {
      commands: commandsFlag(),
      cpus: cpusFlag(),
      database: databaseFlag(),
      memory: memoryFlag(),
      module: moduleFlag(),
      name: nameFlag(),
      nodes: nodesFlag({
         default: 1,
         max: 5,
         min: 1
      }),
      packages: packagesFlag(),
      port: portFlag({
         default: 2200,
         max: 2300,
         min: 2200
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

      // Create spinner
      this.log();
      ux.action.start('Creating cluster');

      // Create cluster
      if (
         await cluster.create({
            commands: flags.commands,
            cpus: flags.cpus,
            database: flags.database,
            memory: flags.memory,
            module: flags.module,
            name: flags.name,
            nodes: flags.nodes,
            packages: flags.packages,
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
