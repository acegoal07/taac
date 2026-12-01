import { Command, ux } from '@oclif/core';
import net from 'node:net';
import { Client } from 'ssh2';

import { nameArg, portArg } from '../../args/index.js';
import { portFlag } from '../../flags/index.js';
import Cluster from '../../lib/cluster.js';
import { dockerUp } from '../../lib/util.js';

export default class SshForward extends Command {
   static override readonly args = {
      name: nameArg(),
      port: portArg({
         description: 'The port number forwarded from the cluster ',
         min: 1
      })
   };

   static override readonly description = 'Port forward out of the cluster to the current device';

   static override readonly flags = {
      port: portFlag({
         description: 'The destination port for the forwarding',
         min: 1
      })
   };

   public async run(): Promise<void> {
      const { args, flags } = await this.parse(SshForward);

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

      // Check that the cluster is running
      if (!(await cluster.isUp())) {
         ux.action.stop(ux.colorize('red', 'Not Running'));
         this.error(ux.colorize('red', 'The cluster needs to running to be able to SSH into it'));
      }

      ux.action.stop(ux.colorize('green', 'Complete'));
      this.log();

      // Get SHH client
      const conn = new Client();
      const connectionInfo = await cluster.connectionInfo();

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
