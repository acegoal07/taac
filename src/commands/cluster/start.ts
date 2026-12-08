import { Command, ux } from '@oclif/core';

import { nameArg } from '../../args/index.js';
import { checkCluster, checkDocker } from '../../lib/checkers.js';
import Cluster from '../../lib/cluster.js';
import { handleClusterError } from '../../lib/erros.js';

export default class ClusterStart extends Command {
   static override readonly args = { name: nameArg() };

   static override readonly description = 'Starts a stopped taac cluster';

   public async run(): Promise<void> {
      const { args } = await this.parse(ClusterStart);

      this.log();

      // Check whether docker is running
      await checkDocker(this);

      // Get the cluster
      const cluster = new Cluster(args.name);

      // Check that a cluster exists
      await checkCluster(this, cluster, { state: 'down' });

      // Start up container
      this.log(
         ux.colorize(
            'yellow',
            '\nIf this is your first time starting the cluster\nit can take a while to create the image so be patient\n'
         )
      );

      // Start cluster
      ux.action.start(`Starting ${cluster.name}`);
      await cluster
         .start()
         .then(() => {
            ux.action.stop(ux.colorize('green', 'Successful'));
            this.log(
               ux.colorize(
                  'green',
                  `\n${args.name} has been started and can now be connect to using:\ntaac ssh ${cluster.name}\n`
               ) +
                  ux.colorize(
                     'yellow',
                     '\nSome nodes might still be starting so might not be accessible straight away\n'
                  )
            );
         })
         .catch((error: unknown) => {
            ux.action.stop(ux.colorize('red', 'Failed'));

            const errorMessage = handleClusterError(error);

            this.error(
               ux.colorize(
                  'red',
                  `\nAn error occurred while starting the cluster:\n${errorMessage}`
               )
            );
         });
   }
}
