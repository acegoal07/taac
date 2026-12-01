import { Command, ux } from '@oclif/core';
import { Client } from 'ssh2';

import { nameArg } from '../../args/index.js';
import Cluster from '../../lib/cluster.js';
import { dockerUp } from '../../lib/util.js';

export default class SSHIndex extends Command {
   static override readonly args = { name: nameArg() };

   static override readonly description = 'SSH into a running taac clusters';

   public async run(): Promise<void> {
      const { args } = await this.parse(SSHIndex);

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
