import { Command, ux } from '@oclif/core';

import {
   autostartFlag,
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
import { checkDocker } from '../../lib/checkers.js';
import { clusterOptions } from '../../lib/cluster-options.js';
import Cluster from '../../lib/cluster/index.js';
import { handleClusterError } from '../../lib/errors.js';
import { createNodeName } from '../../lib/util.js';

export default class ClusterCreate extends Command {
   static override readonly description = 'Creates a cluster using the flags provided';
   static override readonly flags = {
      autostart: autostartFlag({ default: false }),
      commands: commandsFlag({
         default: clusterOptions.commands.default
      }),
      cpus: cpusFlag({
         default: clusterOptions.nodes.cpus.default,
         min: clusterOptions.nodes.cpus.min
      }),
      database: databaseFlag({
         default: clusterOptions.database.default
      }),
      memory: memoryFlag({
         default: clusterOptions.nodes.memory.default,
         min: clusterOptions.nodes.memory.min
      }),
      module: moduleFlag({
         default: clusterOptions.module.default,
         options: clusterOptions.module.options
      }),
      name: nameFlag({
         default: clusterOptions.name.default
      }),
      nodes: nodesFlag({
         default: clusterOptions.nodes.count.default,
         max: clusterOptions.nodes.count.max,
         min: clusterOptions.nodes.count.min
      }),
      packages: packagesFlag({
         default: clusterOptions.packages.default
      }),
      port: portFlag({
         default: clusterOptions.port.default,
         max: clusterOptions.port.max,
         min: clusterOptions.port.min
      })
   };

   public async run(): Promise<void> {
      const { flags } = await this.parse(ClusterCreate);

      // Get cluster
      const cluster = new Cluster(flags.name);

      // Check if the cluster already exists
      if (cluster.exists()) {
         this.error(ux.colorize('red', 'A cluster with that name already exists\n'));
      }

      this.log();

      // Create spinner
      ux.action.start('Creating cluster');

      // Create cluster
      const createdCluster = await cluster.create({
         commands: Array.isArray(flags.commands)
            ? [...new Set(flags.commands.filter((item) => item.trim().length > 0))]
            : flags.commands,
         database: flags.database,
         module: flags.module,
         name: flags.name,
         nodes: [
            {
               count: flags.nodes,
               cpus: flags.cpus,
               memory: flags.memory,
               prefix: clusterOptions.nodes.prefix.default
            }
         ],
         packages: Array.isArray(flags.packages)
            ? [...new Set(flags.packages.filter((item) => item.trim().length > 0))]
            : flags.packages,
         partitions: [
            {
               default: true,
               name: clusterOptions.partitions.name.default,
               nodes: Array.from({ length: flags.nodes }, (_, i) =>
                  createNodeName(i + 1, clusterOptions.nodes.prefix.default)
               )
            }
         ],
         port: flags.port,
         users: [
            {
               sudo: true,
               username: clusterOptions.users.username.default
            }
         ]
      });

      if (createdCluster.success) {
         // Success spinner
         ux.action.stop(ux.colorize('green', 'successful'));

         // Show cluster information
         this.log(
            ux.colorize(
               'green',
               `\nThe ${cluster.name} cluster has been saved to:\n${cluster.path}`
            )
         );

         // Show how to start if autostart isn't enabled
         if (!flags.autostart) {
            this.log(
               ux.colorize(
                  'green',
                  `\nYou can now start up the cluster using:\ntaac cluster:start ${cluster.name}\n`
               )
            );

            this.exit(0);
         }

         // Check whether docker is running
         await checkDocker(this);

         // Start the cluster if autostart is enabled
         ux.action.start(`Starting ${cluster.name}`);

         this.log(
            ux.colorize(
               'yellow',
               '\nIf this is your first time starting the cluster\nit can take a while to create the image so be patient\n'
            )
         );

         await cluster
            .start()
            .then(() => {
               ux.action.stop(ux.colorize('green', 'Successful'));
               this.log(
                  ux.colorize(
                     'green',
                     `\n${cluster.name} has been started and can now be connected to using:\ntaac ssh ${cluster.name}\n`
                  ) +
                     ux.colorize(
                        'yellow',
                        '\nSome nodes might still be starting so might not be accessible straight away\n'
                     )
               );
            })
            .catch(async (error: unknown) => {
               try {
                  await cluster.stop();
               } catch {}

               ux.action.stop(ux.colorize('red', 'Failed'));

               this.error(
                  ux.colorize(
                     'red',
                     `An error occurred while starting the cluster:\n${handleClusterError(error)}\n`
                  )
               );
            });
      } else {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(
            ux.colorize(
               'red',
               `Failed to create a cluster:\n${handleClusterError(createdCluster.error)}\n`
            )
         );
      }
   }
}
