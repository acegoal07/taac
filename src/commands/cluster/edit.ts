import { Command, ux } from '@oclif/core';

import { nameArg } from '../../args/index.js';
import {
   commandsFlag,
   cpusFlag,
   databaseFlag,
   memoryFlag,
   moduleFlag,
   nodesFlag,
   packagesFlag,
   portFlag
} from '../../flags/index.js';
import { checkCluster, checkDocker } from '../../lib/checkers.js';
import { clusterOptions } from '../../lib/cluster-options.js';
import { type ClusterData } from '../../lib/cluster-schema.js';
import Cluster from '../../lib/cluster.js';

export default class ClusterEdit extends Command {
   static override readonly args = { name: nameArg() };

   static override readonly description = 'Edits a taac cluster';
   static override readonly flags = {
      commands: commandsFlag(),
      cpus: cpusFlag({
         min: clusterOptions.min.partition.cpus
      }),
      database: databaseFlag(),
      memory: memoryFlag({
         min: clusterOptions.min.partition.memory
      }),
      module: moduleFlag({
         options: clusterOptions.choices.module
      }),
      nodes: nodesFlag({
         min: clusterOptions.min.partition.count
      }),
      packages: packagesFlag(),
      port: portFlag({
         max: clusterOptions.max.port,
         min: clusterOptions.min.port
      })
   };

   public async run(): Promise<void> {
      const { args, flags } = await this.parse(ClusterEdit);

      this.log();

      // Check whether docker is running
      await checkDocker(this);

      // Get cluster
      const cluster = new Cluster(args.name);

      // Check that cluster exists
      await checkCluster(this, cluster);

      // Get cluster information
      const clusterData: ClusterData | undefined = cluster.dumpInfo();

      // Make sure there is cluster information
      if (!clusterData) {
         this.error(ux.colorize('red', 'Failed to retrieve cluster information'));
      }

      // Merge new data with old
      const { nodes: _nodes, ...applicableFlags } = flags;

      const updates = Object.fromEntries(
         Object.entries(applicableFlags).filter(([, value]) => value !== undefined)
      ) as Partial<Omit<ClusterData, 'name' | 'nodes'>>;

      // Merge the options
      const updatedCluster: ClusterData = {
         ...clusterData,
         ...updates
      };

      // Destroy old cluster if data changed
      const isChanged = (Object.keys(clusterData) as Array<keyof ClusterData>).some(
         (key) => JSON.stringify(clusterData[key]) !== JSON.stringify(updatedCluster[key])
      );

      // Make sure there is ta least one change
      if (!isChanged) {
         this.error(ux.colorize('yellow', 'No changes were made'));
      }

      // Destroys the cluster
      ux.action.start('Clearing old cluster information');
      if (await cluster.destroy()) {
         ux.action.stop(ux.colorize('green', 'Successful'));
      } else {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(ux.colorize('red', 'Failed to clear old cluster information'));
      }

      // Create updated cluster
      ux.action.start('Updating cluster with new options');
      if (await cluster.create(updatedCluster)) {
         ux.action.stop(ux.colorize('green', 'Successful'));
      } else {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(ux.colorize('red', 'Failed to update cluster with new options'));
      }
   }
}
