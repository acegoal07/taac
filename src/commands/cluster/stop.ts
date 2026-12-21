import { Command, ux } from '@oclif/core';

import { nameArg } from '../../args/index.js';
import { checkCluster, checkDocker } from '../../lib/checkers.js';
import Cluster from '../../lib/cluster/index.js';
import { handleClusterError } from '../../lib/errors.js';

export default class ClusterStop extends Command {
   static override readonly args = { name: nameArg() };
   static override readonly description = 'Stops a running taac cluster';

   public async run(): Promise<void> {
      const { args } = await this.parse(ClusterStop);

      this.log();

      // Check whether docker is running
      await checkDocker(this);

      // Get the cluster
      const cluster = new Cluster(args.name);

      // Check that a cluster exists
      await checkCluster(this, cluster, { state: 'up' });

      // Stop the cluster
      ux.action.start(`Stopping ${cluster.name}`);
      await cluster
         .stop()
         .then(() => {
            ux.action.stop(ux.colorize('green', 'Successful'));
            this.log(ux.colorize('green', `\n${cluster.name} has been stopped\n`));
         })
         .catch((error: unknown) => {
            ux.action.stop(ux.colorize('red', 'Failed'));
            this.error(
               ux.colorize(
                  'red',
                  `\nAn error occurred while stopping the cluster:\n${handleClusterError(error)}`
               )
            );
         });
   }
}
