import { down, exec, type IDockerComposeResult, ps, stop, upAll } from 'docker-compose';
import { Eta } from 'eta';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { appendFile, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { pathToCLIAssets, pathToCluster } from './paths.js';
import { createKeyPair, createNodeName } from './util.js';

/**
 * The options that are available within a cluster
 */
export type PartitionOptions = {
   count: number;
   cpus: number;
   memory: number;
   name: string;
};

export type ClusterOptions = {
   commands: string[];
   database: boolean;
   module: string;
   name: string;
   packages: string[];
   partitions: PartitionOptions[];
   port: number;
};

/**
 * An instance of a cluster used for management and control
 */
export default class Cluster {
   public readonly name: string;
   public readonly path: string;
   private options: ClusterOptions | undefined;

   /**
    * Create's the cluster class
    * @param name The name of the cluster
    */
   constructor(name: string) {
      this.name = name;
      this.path = pathToCluster(name);
      this.options = this.readInfo();
   }

   /**
    * Creates the SSH connection information for the cluster
    * @returns The SSH connection information
    */
   async connectionInfo(): Promise<{
      host: string;
      port: number;
      privateKey: string;
      privateKeyPath: string;
      username: string;
   }> {
      return {
         host: 'localhost',
         port: this.options?.port ?? 2200,
         privateKey: await readFile(path.join(this.path, 'cluster_key'), 'utf8'),
         privateKeyPath: path.join(this.path, 'cluster_key'),
         username: 'dev'
      };
   }

   /**
    * Create's all the clusters information
    * @param options The cluster options
    * @returns Whether or not the creation was successful
    */
   async create(options: ClusterOptions): Promise<boolean> {
      try {
         // Reused variables
         const authorizedKeys = path.join(this.path, 'authorized_keys');

         // Make required directories
         await mkdir(this.path, { recursive: true });
         await mkdir(path.join(this.path, 'hostkeys'), { recursive: true });
         await mkdir(path.join(this.path, 'conf'), { recursive: true });

         //  Generate cluster keys
         createKeyPair(authorizedKeys, path.join(this.path, 'cluster_key'));

         // Generate login node keys
         const loginKeyPair = createKeyPair(
            authorizedKeys,
            path.join(this.path, 'hostkeys', 'login_ssh_host_ed25519_key')
         );
         await appendFile(path.join(this.path, 'known_hosts'), `login ${loginKeyPair.public}\n`);

         // Generate database keys
         createKeyPair(
            authorizedKeys,
            path.join(this.path, 'hostkeys', 'database_ssh_host_ed25519_key')
         );

         // Generate node host keys
         await Promise.all(
            Array.from({ length: options.partitions.length }, async (__dirname, i) => {
               await Promise.all(
                  Array.from({ length: options.partitions[i].count }, async (_, j) => {
                     const nodeName = createNodeName(j + 1, options.partitions[i].name);

                     const keyPair = createKeyPair(
                        authorizedKeys,
                        path.join(this.path, 'hostkeys', `${nodeName}_ssh_host_ed25519_key`)
                     );

                     await appendFile(
                        path.join(this.path, 'known_hosts'),
                        `${nodeName} ${keyPair.public}\n`
                     );
                  })
               );
            })
         );

         // Generate key for moving between clusters
         createKeyPair(authorizedKeys, path.join(this.path, 'shared_cluster_key'));

         // Setup eta
         const eta = new Eta({
            views: pathToCLIAssets(__dirname, 'templates')
         });

         // Create compose.yaml
         await writeFile(path.join(this.path, 'compose.yaml'), eta.render('compose', options));

         // Create docker file
         await writeFile(path.join(this.path, 'dockerfile'), eta.render('dockerfile', options));

         // Copy all entrypoint scripts
         await cp(pathToCLIAssets(__dirname, 'entrypoint_scripts'), this.path, {
            recursive: true
         });

         // Copy all setup scripts
         await cp(
            pathToCLIAssets(__dirname, 'setup_scripts'),
            path.join(this.path, 'setup_scripts'),
            {
               recursive: true
            }
         );

         // Generate cluster configs
         await writeFile(
            path.join(this.path, 'conf', 'slurm.conf'),
            eta.render('slurmconf', options)
         );
         if (options.database) {
            await writeFile(
               path.join(this.path, 'conf', 'slurmdbd.conf'),
               eta.render('slurmdbd', options)
            );
         }

         // Create cluster information file
         await writeFile(path.join(this.path, 'info.json'), JSON.stringify(options));

         // Generate munge key
         await writeFile(path.join(this.path, 'munge.key'), randomBytes(256));

         // Set the class information
         this.options = options;

         return true;
      } catch (error) {
         console.log(error);

         await rm(this.path, {
            force: true,
            recursive: true
         });

         return false;
      }
   }

   /**
    * Destroys the cluster, removes it's files and deletes it's images
    * @param shouldPreserveFiles whether or not to delete the cluster files (default: true)
    * @returns Whether the destroying of the cluster was successful
    */
   async destroy(shouldPreserveFiles = true): Promise<boolean> {
      try {
         // Take down the cluster container and delete it
         await down({
            commandOptions: ['-v', ['--rmi', 'all']],
            cwd: this.path
         });

         if (!shouldPreserveFiles) {
            // Delete it's folder
            await rm(this.path, {
               force: true,
               recursive: true
            });

            // Set it's options to null
            this.options = undefined;
         }

         return true;
      } catch {
         return false;
      }
   }

   /**
    * Returns all the options from the cluster
    * @returns The clusters information
    */
   dumpInfo(): ClusterOptions | undefined {
      return this.options;
   }

   /**
    * Executes a command on the login node of the cluster
    * @param command The command to execute
    * @returns The outcome of the command
    */
   async execCommand(command: string): Promise<IDockerComposeResult | undefined> {
      const clusterInformation = await ps({ cwd: this.path });
      const loginContainer = clusterInformation.data.services.find(
         ({ name }) => name === `${this.name}-login`
      );

      if (!loginContainer) {
         return;
      }

      return exec(loginContainer.name, command);
   }

   /**
    * Checks whether the clusters exists or not
    * @returns {boolean} Whether ot not the clusters exists
    */
   exists(): boolean {
      return this.options !== undefined;
   }

   /**
    * Checks whether or not all the containers in a cluster is running
    * @returns Whether or not the cluster is running
    */
   async isUp(): Promise<boolean> {
      try {
         const clusterInformation = await ps({ commandOptions: ['--all'], cwd: this.path });

         return (
            clusterInformation.data.services.length > 0 &&
            clusterInformation.data.services.every((service) =>
               service.state.toLowerCase().startsWith('up')
            )
         );
      } catch {
         return false;
      }
   }

   /**
    * Reads the cluster information from it's JSON file
    * @returns {ClusterOptions | undefined} The cluster options
    */
   readInfo(): ClusterOptions | undefined {
      try {
         return (
            (JSON.parse(
               readFileSync(path.join(this.path, 'info.json'), 'utf8')
            ) as ClusterOptions) ?? undefined
         );
      } catch {
         return undefined;
      }
   }

   /**
    * Starts up the cluster
    * @returns The async start
    */
   async start(): Promise<IDockerComposeResult> {
      return upAll({ cwd: this.path });
   }

   /**
    * Stop the cluster
    * @returns The async stop
    */
   async stop(): Promise<IDockerComposeResult> {
      return stop({ cwd: this.path });
   }
}
