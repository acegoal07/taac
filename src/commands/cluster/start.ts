import { Command, ux } from '@oclif/core';

import { nameArg } from '../../args/index.js';
import Cluster from '../../lib/cluster.js';
import { dockerUp } from '../../lib/util.js';

export default class ClusterStart extends Command {
   static override readonly args = { name: nameArg() };

   static override readonly description = 'Starts a stopped taac cluster';

   public async run(): Promise<void> {
      const { args } = await this.parse(ClusterStart);

      // Check whether docker is running
      this.log();
      ux.action.start('Checking docker');

      if (!(await dockerUp())) {
         ux.action.stop(ux.colorize('red', 'Down'));
         this.error(ux.colorize('red', 'Docker needs to be running'));
      }

      ux.action.stop(ux.colorize('green', 'Running'));

      // Get the cluster
      ux.action.start('Checking cluster');
      const cluster = new Cluster(args.name);

      // Check that a cluster exists
      if (!cluster.exists()) {
         ux.action.stop(ux.colorize('yellow', 'Not Found'));
         this.error(ux.colorize('yellow', 'No cluster exists with that name'));
      }

      // Check if anything within the cluster is running
      if (await cluster.isUp()) {
         ux.action.stop(ux.colorize('red', 'Already Running'));
         this.error(ux.colorize('red', 'The cluster is already running'));
      }

      ux.action.stop(ux.colorize('green', 'Complete'));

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
            this.error(
               ux.colorize(
                  'red',
                  `\nAn error occurred while starting the cluster:\n${error instanceof Error ? error.message : String(error)}`
               )
            );
         });
   }
}
