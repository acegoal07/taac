import { Command, ux } from '@oclif/core';
import net from 'node:net';
import { Client } from 'ssh2';

import { nameArg, portArg } from '../../args/index.js';
import { portFlag, userFlag } from '../../flags/index.js';
import { checkCluster, checkDocker } from '../../lib/checkers.js';
import Cluster from '../../lib/cluster/index.js';

export default class SshForward extends Command {
   static override readonly args = {
      name: nameArg(),
      port: portArg({
         description: 'The port number forwarded from the cluster',
         max: 65_535,
         min: 1
      })
   };

   static override readonly description = 'Port forward out of the cluster to the current device';
   static override readonly flags = {
      port: portFlag({
         description: 'The destination port for the forwarding',
         max: 65_535,
         min: 1
      }),
      user: userFlag()
   };

   public async run(): Promise<void> {
      const { args, flags } = await this.parse(SshForward);

      this.log();

      // Check whether docker is running
      await checkDocker(this);

      // Get cluster
      const cluster = new Cluster(args.name);

      // Checks whether the cluster controller is reachable
      await checkCluster(this, cluster, { scope: 'controller', state: 'up' });

      this.log();

      // Get connection information
      const connectionInfo = await cluster.connectionInfo(flags.user);

      // Make sure the user exists
      if (!connectionInfo) {
         if (flags.user) {
            this.error(
               ux.colorize('red', `No user with the username ${flags.user} exists on the cluster\n`)
            );
         } else {
            this.error(ux.colorize('red', `No user could be found from the cluster\n`));
         }
      }

      // Get SSH client
      const conn = new Client();

      // Handle port forwarding
      await new Promise<void>((resolve, reject) => {
         conn.on('ready', () => {
            const server = net.createServer((localSocket) => {
               conn.forwardOut('127.0.0.1', 0, '127.0.0.1', args.port, (err, remoteSocket) => {
                  if (err) {
                     this.log(`Forwarding error: ${err.message}`);
                     localSocket.destroy();
                     return;
                  }

                  localSocket.pipe(remoteSocket);
                  remoteSocket.pipe(localSocket);

                  localSocket.on('error', (error: NodeJS.ErrnoException) => {
                     this.log(`Local socket error: ${error.message}`);
                     remoteSocket.destroy();
                  });

                  remoteSocket.on('error', (error: NodeJS.ErrnoException) => {
                     this.log(`Remote socket error: ${error.message}`);
                     localSocket.destroy();
                  });
               });
            });

            server.on('error', (err) => {
               this.log(`Tunnel server error: ${err.message}`);
               reject(err);
            });

            server.listen(flags.port ?? args.port, '127.0.0.1', () => {
               this.log(
                  `Forwarding localhost:${flags.port ?? args.port} -> cluster:localhost:${args.port}\n`
               );
            });
         });

         // Handle SSH errors
         conn.on('error', reject);

         // Handle SSH errors
         conn.connect(connectionInfo);
      });
   }
}
