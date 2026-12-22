import { Command, ux } from '@oclif/core';

import { nameArg } from '../../args/index.js';
import Cluster from '../../lib/cluster/index.js';
import { handleClusterError } from '../../lib/errors.js';
import { type ClusterData } from '../../lib/schema/cluster-data.js';

export default class ClusterDuplicate extends Command {
   static override readonly args = {
      target: nameArg({
         description: 'The name of the cluster to duplicate'
      }),
      // eslint-disable-next-line perfectionist/sort-objects
      destination: nameArg({
         description: 'The name of the duplicate cluster'
      })
   };

   static override readonly description = "Duplicates a cluster you've already made";

   public async run(): Promise<void> {
      const { args } = await this.parse(ClusterDuplicate);

      // Get target cluster
      const targetCluster = new Cluster(args.target);

      // Make sure the target cluster exists
      if (!targetCluster.exists()) {
         this.error(ux.colorize('red', "The targeted cluster doesn't exist\n"));
      }

      // Get the destination cluster
      const destinationCluster = new Cluster(args.destination);

      // Make sure the destination doesn't already exist
      if (destinationCluster.exists()) {
         this.error(ux.colorize('red', 'The destination cluster already exists\n'));
      }

      // Create spinner
      this.log();
      ux.action.start('Creating cluster');

      // Get cluster information
      const clusterData: ClusterData | undefined = targetCluster.dumpInfo();

      // Make sure there is cluster information
      if (!clusterData) {
         this.error(ux.colorize('red', 'Failed to retrieve cluster information\n'));
      }

      // Create cluster
      const createdCluster = await destinationCluster.create({
         ...clusterData,
         name: destinationCluster.name
      });
      if (createdCluster.success) {
         // Success spinner
         ux.action.stop(ux.colorize('green', 'successful'));

         // Show cluster information
         this.log(
            ux.colorize(
               'green',
               `\nThe ${destinationCluster.name} cluster has been saved to:\n${destinationCluster.path}\n\nYou can now start up the cluster using:\ntaac cluster:start ${destinationCluster.name}\n`
            )
         );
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
