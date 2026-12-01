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
import Cluster, { type ClusterOptions } from '../../lib/cluster.js';
import { dockerUp } from '../../lib/util.js';

export default class ClusterEdit extends Command {
   static override readonly args = { name: nameArg() };

   static override readonly description = "Edit's a taac cluster";
   static override readonly flags = {
      commands: commandsFlag(),
      cpus: cpusFlag(),
      database: databaseFlag(),
      memory: memoryFlag(),
      module: moduleFlag(),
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
      const { args, flags } = await this.parse(ClusterEdit);

      // Check whether docker is running
      this.log();
      ux.action.start('Checking docker');

      if (!(await dockerUp())) {
         ux.action.stop(ux.colorize('red', 'Down'));
         this.error(ux.colorize('red', 'Docker needs to be running'));
      }

      ux.action.stop(ux.colorize('green', 'Running'));

      // Get cluster
      const cluster = new Cluster(args.name);

      // Check that cluster exists
      if (!cluster.exists()) {
         this.error(ux.colorize('red', "The cluster you're trying to edit doesn't exists"));
      }

      // Get cluster information
      const clusterData: ClusterOptions | undefined = cluster.dumpInfo();

      // Make sure there is cluster information
      if (!clusterData) {
         this.error(ux.colorize('red', 'Failed to retrieve cluster information'));
      }

      // Merge new data with old
      const updates = Object.fromEntries(
         Object.entries(flags).filter(([, value]) => value !== undefined)
      ) as Partial<Omit<ClusterOptions, 'name'>>;

      // Merge the options
      const updatedCluster: ClusterOptions = {
         ...clusterData,
         ...updates
      };

      // Destroy old cluster if data changed
      const isChanged = (Object.keys(clusterData) as Array<keyof ClusterOptions>).some(
         (key) => clusterData[key] !== updatedCluster[key]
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
