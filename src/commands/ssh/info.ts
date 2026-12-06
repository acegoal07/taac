import { Command } from '@oclif/core';

import { nameArg } from '../../args/index.js';
import { checkCluster } from '../../lib/checkers.js';
import Cluster from '../../lib/cluster.js';

export default class SshInfo extends Command {
   static override readonly args = { name: nameArg() };

   static override readonly description = 'Get taac cluster SSH information';

   public async run(): Promise<void> {
      const { args } = await this.parse(SshInfo);

      this.log();

      // Get cluster
      const cluster = new Cluster(args.name);

      // Checks whether the cluster exists
      await checkCluster(this, cluster);

      // Get cluster SSH connection information
      const connectionInformation = await cluster.connectionInfo();

      // Output SSH connection information
      this.log(
         `\nusername: ${connectionInformation.username}\nhost: ${connectionInformation.host}\nport: ${connectionInformation.port}\nKey path: ${connectionInformation.privateKeyPath}\n`
      );
   }
}
