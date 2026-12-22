import { Command, ux } from '@oclif/core';
import { cp, mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { nameArg } from '../../args/index.js';
import {
   commandsFlag,
   databaseFlag,
   moduleFlag,
   packagesFlag,
   portFlag
} from '../../flags/index.js';
import { checkCluster, checkDocker } from '../../lib/checkers.js';
import { clusterOptions } from '../../lib/cluster-options.js';
import Cluster from '../../lib/cluster/index.js';
import { handleClusterError } from '../../lib/errors.js';
import { type ClusterData } from '../../lib/schema/cluster-data.js';

export default class ClusterEdit extends Command {
   static override readonly args = { name: nameArg() };
   static override readonly description = 'Edits a taac cluster';
   static override readonly flags = {
      commands: commandsFlag(),
      database: databaseFlag(),
      module: moduleFlag({
         options: clusterOptions.module.options
      }),
      packages: packagesFlag(),
      port: portFlag({
         max: clusterOptions.port.max,
         min: clusterOptions.port.min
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
      await checkCluster(this, cluster, {
         state: 'down',
         stateMessage: 'The cluster must be stopped to edit'
      });

      // Get cluster information
      const clusterData = cluster.dumpInfo();
      const clusterMetadata = await cluster.readMetadata();

      // Make sure there is cluster information
      if (!clusterData) {
         this.error(ux.colorize('red', 'Failed to retrieve cluster information\n'));
      }

      // Merge with old settings
      const updatedCluster: ClusterData = {
         ...clusterData,
         ...Object.fromEntries(
            Object.entries(flags)
               .filter(([, value]) => value !== undefined)
               .map(([key, value]) => [
                  key,
                  Array.isArray(value)
                     ? [
                          ...new Set(
                             (value as unknown[]).filter(
                                (item): item is string =>
                                   typeof item === 'string' && item.trim().length > 0
                             )
                          )
                       ]
                     : value
               ])
         )
      };

      // Destroy old cluster if data changed
      const isChanged = (Object.keys(clusterData) as Array<keyof ClusterData>).some(
         (key) => JSON.stringify(clusterData[key]) !== JSON.stringify(updatedCluster[key])
      );

      // Make sure there is at least one change
      if (!isChanged) {
         this.error(ux.colorize('yellow', 'No changes were made\n'));
      }

      // Copy the cluster to temp as a backup for restore on failure
      ux.action.start('Backing up old cluster');

      const backupPath = await mkdtemp(path.join(os.tmpdir(), 'taac-'));

      try {
         await cp(cluster.path, backupPath, { recursive: true });
         const destroy = await cluster.destroy(false);
         if (!destroy.success) {
            await rm(backupPath, { force: true, recursive: true });
            ux.action.stop(ux.colorize('red', 'Failed'));
            this.error(
               ux.colorize(
                  'red',
                  `Failed to destroy cluster:\n${handleClusterError(destroy.error)}\n`
               )
            );
         }

         ux.action.stop(ux.colorize('green', 'Successful'));
      } catch {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(ux.colorize('red', 'Failed to backup cluster\n'));
      }

      // Create updated cluster
      ux.action.start('Updating cluster with new options');
      const createdCluster = await cluster.create(updatedCluster);
      if (createdCluster.success) {
         await cluster.writeMetadata(clusterMetadata);
         await rm(backupPath, { force: true, recursive: true });
         ux.action.stop(ux.colorize('green', 'Successful'));
         this.log(
            ux.colorize('green', `\nSuccessfully updated ${cluster.name} with its new options\n`)
         );
      } else {
         await cp(backupPath, cluster.path, { recursive: true });
         await rm(backupPath, { force: true, recursive: true });
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(
            ux.colorize(
               'red',
               `Failed to update cluster with new options:\n${handleClusterError(createdCluster.error)}\n`
            )
         );
      }
   }
}
