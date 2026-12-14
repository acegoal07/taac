import { Command, ux } from '@oclif/core';

import { nameArg } from '../../args/index.js';
import { userFlag } from '../../flags/index.js';
import { checkCluster } from '../../lib/checkers.js';
import Cluster from '../../lib/cluster.js';

export default class SshInfo extends Command {
   static override readonly args = { name: nameArg() };
   static override readonly description = 'Get taac cluster SSH information';
   static override readonly flags = { user: userFlag() };

   public async run(): Promise<void> {
      const { args, flags } = await this.parse(SshInfo);

      this.log();

      // Get cluster
      const cluster = new Cluster(args.name);

      // Checks whether the cluster exists
      await checkCluster(this, cluster);

      // Get cluster SSH connection information
      const connectionInfo = await cluster.connectionInfo(flags.user);

      // Make sure the user exists
      if (!connectionInfo) {
         if (flags.user) {
            this.error(
               ux.colorize('red', `No user with the username ${flags.user} exists on the cluster`)
            );
         } else {
            this.error(ux.colorize('red', `No user could be found from the cluster`));
         }
      }

      // Output SSH connection information
      this.log(
         `\nusername: ${
            flags.user
               ? connectionInfo.username
               : cluster
                    .dumpInfo()
                    ?.users.map((user) => user.username)
                    .join('|')
         }\nhost: ${connectionInfo.host}\nport: ${connectionInfo.port}\nKey path: ${connectionInfo.privateKeyPath}\n`
      );
   }
}
