import { Command, ux } from '@oclif/core';
import { Client, type ClientChannel } from 'ssh2';

import { nameArg } from '../../args/index.js';
import { userFlag } from '../../flags/index.js';
import { checkCluster, checkDocker } from '../../lib/checkers.js';
import Cluster from '../../lib/cluster.js';

export default class SshIndex extends Command {
   static override readonly args = { name: nameArg() };
   static override readonly description = 'SSH into a running taac clusters';
   static override readonly flags = {
      user: userFlag()
   };

   public async run(): Promise<void> {
      const { args, flags } = await this.parse(SshIndex);

      this.log();

      // Check whether docker is running
      await checkDocker(this);

      // Get cluster
      const cluster = new Cluster(args.name);

      // Checks whether the cluster controller is reachable
      await checkCluster(this, cluster, { scope: 'controller', state: 'up' });

      this.log();

      // Get connection info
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

      // Get SHH client
      const conn = new Client();

      // Keep up-to-date with the terminal size so the remote shell can be resized alongside it
      const updatePtySize = (stream: ClientChannel) => {
         const resize = () => {
            const { columns, rows } = process.stdout;
            if (columns !== undefined && rows !== undefined) {
               stream.setWindow(rows, columns, 0, 0);
            }
         };

         resize();
         process.stdout.on('resize', resize);
         return () => {
            process.stdout.off('resize', resize);
         };
      };

      // Handle SSH client
      await new Promise<void>((resolve, reject) => {
         conn.on('ready', () => {
            conn.shell(
               {
                  cols: process.stdout.columns ?? 80,
                  rows: process.stdout.rows ?? 24
               },
               (err, stream) => {
                  if (err) {
                     reject(err);
                     return;
                  }

                  stream.once('close', () => {
                     process.stdout.off('resize', updatePtySize(stream));
                  });

                  stream.on('data', (data: Uint8Array) => {
                     process.stdout.write(data);
                  });

                  process.stdin.on('data', (data: Uint8Array) => {
                     stream.write(data);
                  });

                  process.stdin.setRawMode?.(true);
                  process.stdin.resume();

                  process.stdin.on('end', () => {
                     stream.end();
                     conn.end();
                  });

                  stream.on('close', () => {
                     process.stdin.setRawMode?.(false);
                     process.stdin.pause();
                     conn.end();

                     resolve();
                  });

                  stream.on('error', reject);
               }
            );
         });

         // Handle SSH errors
         conn.on('error', reject);

         // Connect to SSH
         conn.connect(connectionInfo);
      });
   }
}
