import { Command } from '@oclif/core';
import { Client } from 'ssh2';

import { nameArg } from '../../args/index.js';
import { checkCluster, checkDocker } from '../../lib/checkers.js';
import Cluster from '../../lib/cluster.js';

export default class SSHIndex extends Command {
   static override readonly args = { name: nameArg() };

   static override readonly description = 'SSH into a running taac clusters';

   public async run(): Promise<void> {
      const { args } = await this.parse(SSHIndex);

      this.log();

      // Check whether docker is running
      await checkDocker(this);

      // Get cluster
      const cluster = new Cluster(args.name);

      // Checks whether the cluster exists
      await checkCluster(this, cluster, { state: 'up' });

      this.log();

      // Get SHH client
      const conn = new Client();
      const connectionInfo = await cluster.connectionInfo();

      // Handle SSH client
      await new Promise<void>((resolve, reject) => {
         conn.on('ready', () => {
            conn.shell((err, stream) => {
               if (err) {
                  reject(err);
                  return;
               }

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
            });
         });

         // Handle SSH errors
         conn.on('error', reject);

         // Connect to SSH
         conn.connect(connectionInfo);
      });
   }
}
