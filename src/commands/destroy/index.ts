import { Command, ux } from '@oclif/core';

import { nameArg } from '../../args/index.js';
import { preserveFlag } from '../../flags/preserve.js';
import { checkCluster, checkDocker } from '../../lib/checkers.js';
import { clusterOptions } from '../../lib/cluster-options.js';
import Cluster from '../../lib/cluster/index.js';
import { handleClusterError } from '../../lib/errors.js';

export default class DestroyIndex extends Command {
   static override readonly args = { name: nameArg() };
   static override readonly description = 'Destroys a specific taac cluster';
   static override readonly flags = {
      preserve: preserveFlag({ default: clusterOptions.preserve.default })
   };

   public async run(): Promise<void> {
      const { args, flags } = await this.parse(DestroyIndex);

      this.log();

      // Check whether docker is running
      await checkDocker(this);

      // Get cluster
      const cluster = new Cluster(args.name);

      // Checks whether the cluster exists
      await checkCluster(this, cluster);

      // Destroy and delete cluster
      ux.action.start(`Destroying ${cluster.name}${flags.preserve ? '' : ' and its files'}`);
      const destroyedCluster = await cluster.destroy(flags.preserve);
      if (destroyedCluster.success) {
         ux.action.stop(ux.colorize('green', 'Successful'));
         this.log(`\nSuccessfully destroyed ${cluster.name}\n`);
      } else {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(
            `Failed to destroy ${cluster.name}:\n${handleClusterError(destroyedCluster.error)}\n`
         );
      }
   }
}
