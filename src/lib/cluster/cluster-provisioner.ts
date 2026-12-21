import { Eta } from 'eta';
import { randomBytes } from 'node:crypto';
import { appendFile, chmod, cp, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type Cluster from './index.js';

import { pathToCLIAssets } from '../paths.js';
import { type ClusterData } from '../schema/cluster-data.js';
import { createKeyPair, createNodeName } from '../util.js';

/**
 * Creates all the cluster's information
 * @param cluster The cluster instance
 * @param options The cluster options
 * @returns Whether or not the creation was successful
 */
export async function createCluster(cluster: Cluster, options: ClusterData): Promise<boolean> {
   try {
      // Path to authorised keys file
      const authorizedKeys = path.join(cluster.path, 'authorized_keys');

      // Make required directories
      await mkdir(cluster.path, { recursive: true });
      await mkdir(path.join(cluster.path, 'hostkeys'), { recursive: true });
      await mkdir(path.join(cluster.path, 'conf'), { recursive: true });

      // Generate cluster keys
      await createKeyPair(authorizedKeys, path.join(cluster.path, 'cluster_key'));

      // Generate login node keys
      const loginKeyPair = await createKeyPair(
         authorizedKeys,
         path.join(cluster.path, 'hostkeys', 'login_ssh_host_ed25519_key')
      );
      await appendFile(path.join(cluster.path, 'known_hosts'), `login ${loginKeyPair.public}\n`);

      // Generate node host keys
      await Promise.all(
         options.nodes.map(async (node) => {
            await Promise.all(
               Array.from({ length: node.count }, async (_, j) => {
                  const nodeName = createNodeName(j + 1, node.prefix);

                  const keyPair = await createKeyPair(
                     authorizedKeys,
                     path.join(cluster.path, 'hostkeys', `${nodeName}_ssh_host_ed25519_key`)
                  );

                  await appendFile(
                     path.join(cluster.path, 'known_hosts'),
                     `${nodeName} ${keyPair.public}\n`
                  );
               })
            );
         })
      );

      // Generate key for moving between clusters
      await createKeyPair(authorizedKeys, path.join(cluster.path, 'shared_cluster_key'));

      // Setup eta
      const eta = new Eta({
         views: pathToCLIAssets(__dirname, 'templates')
      });

      // Create compose.yaml
      await writeFile(path.join(cluster.path, 'compose.yaml'), eta.render('compose', options));

      // Create docker file
      await writeFile(path.join(cluster.path, 'dockerfile'), eta.render('dockerfile', options));

      // Copy all entrypoint scripts
      await cp(pathToCLIAssets(__dirname, 'entrypoint_scripts'), cluster.path, {
         recursive: true
      });

      // Copy all setup scripts
      await cp(
         pathToCLIAssets(__dirname, 'setup_scripts'),
         path.join(cluster.path, 'setup_scripts'),
         {
            recursive: true
         }
      );

      // Generate cluster configs
      await writeFile(
         path.join(cluster.path, 'conf', 'slurm.conf'),
         eta.render('slurmconf', options)
      );
      if (options.database) {
         await writeFile(
            path.join(cluster.path, 'conf', 'slurmdbd.conf'),
            eta.render('slurmdbd', options)
         );
      }

      // Create cluster information file
      await writeFile(
         path.join(cluster.path, 'cluster'),
         JSON.stringify({ ...options, name: cluster.name }, null, 2)
      );

      // Generate munge key
      await writeFile(path.join(cluster.path, 'munge.key'), randomBytes(256));
      await chmod(path.join(cluster.path, 'munge.key'), 0o600);

      // Create metadata file
      await cluster.writeMetadata({ createdAt: new Date(), lastStarted: null, timesLaunched: 0 });

      // Set the class information
      cluster.options = options;

      return true;
   } catch {
      await rm(cluster.path, {
         force: true,
         recursive: true
      });

      return false;
   }
}
