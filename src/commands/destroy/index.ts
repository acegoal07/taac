import { Command, ux } from '@oclif/core';

import { nameArg } from '../../args/index.js';
import { preserveFlag } from '../../flags/preserve.js';
import Cluster from '../../lib/cluster.js';
import { dockerUp } from '../../lib/util.js';

export default class DestroyIndex extends Command {
   static override readonly args = { name: nameArg() };

   static override readonly description = 'Destroys a specific taac cluster';

   static override readonly flags = { preserve: preserveFlag() };

   public async run(): Promise<void> {
      const { args, flags } = await this.parse(DestroyIndex);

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

      // Checks whether the cluster exists
      ux.action.start('Checking cluster');

      if (!cluster.exists()) {
         ux.action.stop(ux.colorize('yellow', 'Not Found'));
         this.error(ux.colorize('yellow', 'No cluster with that name exists'));
      }

      ux.action.stop(ux.colorize('green', 'Complete'));

      // Destroy and delete cluster
      ux.action.start(`Destroying ${cluster.name}${flags.preserve ? '' : " and it's files"}`);
      if (await cluster.destroy(flags.preserve)) {
         ux.action.stop(ux.colorize('green', 'Successful'));
         this.log(`\nSuccessfully destroyed ${cluster.name}\n`);
      } else {
         ux.action.stop(ux.colorize('red', 'Failed'));
         this.error(`\nFailed to destroy ${cluster.name}\n`);
      }
   }
}
