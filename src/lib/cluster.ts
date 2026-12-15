import { down, exec, type IDockerComposeResult, ps, stop, upAll } from 'docker-compose';
import { Eta } from 'eta';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { appendFile, chmod, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { type ClusterData, clusterDataSchema } from './cluster-data-schemas.js';
import { type ClusterMetadata, clusterMetadataSchema } from './cluster-metadata-schemas.js';
import { pathToCLIAssets, pathToCluster } from './paths.js';
import { createKeyPair, createNodeName } from './util.js';

/**
 * An instance of a cluster used for management and control
 */
export default class Cluster {
   public readonly name: string;
   public readonly path: string;
   private options: ClusterData | undefined;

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
   async connectionInfo(username?: string): Promise<
      | undefined
      | {
           host: string;
           port: number;
           privateKey: string;
           privateKeyPath: string;
           username: string;
        }
   > {
      username ??= this.options!.users.find((value) => value.sudo)!.username;

      if (!this.hasUser(username)) {
         return undefined;
      }

      return {
         host: 'localhost',
         port: this.options?.port ?? 2200,
         privateKey: await readFile(path.join(this.path, 'cluster_key'), 'utf8'),
         privateKeyPath: path.join(this.path, 'cluster_key'),
         username
      };
   }

   /**
    * Create's all the clusters information
    * @param options The cluster options
    * @returns Whether or not the creation was successful
    */
   async create(options: ClusterData): Promise<boolean> {
      try {
         // Path to authorised keys file
         const authorizedKeys = path.join(this.path, 'authorized_keys');

         // Make required directories
         await mkdir(this.path, { recursive: true });
         await mkdir(path.join(this.path, 'hostkeys'), { recursive: true });
         await mkdir(path.join(this.path, 'conf'), { recursive: true });

         // Generate cluster keys
         await createKeyPair(authorizedKeys, path.join(this.path, 'cluster_key'));

         // Generate login node keys
         const loginKeyPair = await createKeyPair(
            authorizedKeys,
            path.join(this.path, 'hostkeys', 'login_ssh_host_ed25519_key')
         );
         await appendFile(path.join(this.path, 'known_hosts'), `login ${loginKeyPair.public}\n`);

         // Generate node host keys
         await Promise.all(
            options.nodes.map(async (node) => {
               await Promise.all(
                  Array.from({ length: node.count }, async (_, j) => {
                     const nodeName = createNodeName(j + 1, node.prefix);

                     const keyPair = await createKeyPair(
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
         await createKeyPair(authorizedKeys, path.join(this.path, 'shared_cluster_key'));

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
         await writeFile(
            path.join(this.path, 'cluster'),
            JSON.stringify({ ...options, name: this.name }, null, 2)
         );

         // Generate munge key
         await writeFile(path.join(this.path, 'munge.key'), randomBytes(256));
         await chmod(path.join(this.path, 'munge.key'), 0o600);

         // Create metadata file
         await this.writeMetadata({ createdAt: new Date(), lastStarted: null, timesLaunched: 0 });

         // Set the class information
         this.options = options;

         return true;
      } catch {
         await rm(this.path, {
            force: true,
            recursive: true
         });

         return false;
      }
   }

   /**
    * Destroys the cluster, removes its files and deletes its images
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
            // Delete its folder
            await rm(this.path, {
               force: true,
               recursive: true
            });

            // Set its options to null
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
   dumpInfo(): ClusterData | undefined {
      return this.options;
   }

   /**
    * Executes a command on the login node of the cluster
    * @param command The command to execute
    * @returns The outcome of the command
    */
   async execCommand(command: string): Promise<IDockerComposeResult | undefined> {
      return exec('login', command, { cwd: this.path });
   }

   /**
    * Checks whether the clusters exists or not
    * @returns {boolean} Whether ot not the clusters exists
    */
   exists(): boolean {
      return this.options !== undefined;
   }

   /**
    * Checks whether or not the cluster has a user with the given username
    * @param username The username to check for
    * @returns Whether or not a user with that username exists
    */
   hasUser(username: string): boolean {
      return this.options?.users.some((value) => value.username === username) ?? false;
   }

   /**
    * Checks whether or not the cluster controller is running
    * @returns Whether or not the cluster controller is running
    */
   async isControllerUp(): Promise<boolean> {
      try {
         const controllerInformation = await ps({
            commandOptions: ['--all', 'login'],
            cwd: this.path
         });

         return controllerInformation.data.services.some((service) =>
            service.state.toLowerCase().startsWith('up')
         );
      } catch {
         return false;
      }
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
    * Checks whether or not the specified node exists
    * @param node The name of the node
    * @returns Whether or not the node exists
    */
   async nodeExists(node: string): Promise<boolean> {
      try {
         const nodeInformation = await ps({ commandOptions: ['--all', node], cwd: this.path });

         return nodeInformation.data.services.length > 0;
      } catch {
         return false;
      }
   }

   /**
    * Checks whether or not the specified node is running
    * @param node The name of the node
    * @returns Whether or not the node is up
    */
   async nodeStatus(node: string): Promise<'down' | 'up'> {
      try {
         const nodeInformation = await ps({ commandOptions: [node], cwd: this.path });

         return nodeInformation.data.services.some((service) =>
            service.state.toLowerCase().startsWith('up')
         )
            ? 'up'
            : 'down';
      } catch {
         return 'down';
      }
   }

   /**
    * Reads the cluster information from its JSON file
    * @returns {ClusterData | undefined} The cluster options
    */
   readInfo(): ClusterData | undefined {
      let file: string;

      try {
         file = readFileSync(path.join(this.path, 'cluster'), 'utf8');
      } catch {
         return undefined;
      }

      const clusterData = clusterDataSchema.safeParse(JSON.parse(file));

      if (!clusterData.success) {
         return undefined;
      }

      return clusterData.data;
   }

   /**
    * Reads the metadata file
    * @returns A promise resolving to the metadata
    */
   async readMetadata(): Promise<ClusterMetadata> {
      let file: string;

      try {
         file = await readFile(path.join(this.path, 'metadata.json'), 'utf8');
      } catch {
         return clusterMetadataSchema.parse({});
      }

      const clusterMetadata = clusterMetadataSchema.safeParse(JSON.parse(file));

      if (!clusterMetadata.success) {
         return clusterMetadataSchema.parse({});
      }

      return clusterMetadata.data;
   }

   /**
    * Starts up the cluster
    * @returns The async start
    */
   async start(): Promise<IDockerComposeResult> {
      const result = await upAll({ cwd: this.path });

      const data = await this.readMetadata();
      data.lastStarted = new Date();
      data.timesLaunched = (data.timesLaunched ?? 0) + 1;
      await this.writeMetadata(data);

      return result;
   }

   /**
    * Stop the cluster
    * @returns The async stop
    */
   async stop(): Promise<IDockerComposeResult> {
      return stop({ cwd: this.path });
   }

   /**
    * Writes the metadata file
    * @param data The cluster metadata
    */
   async writeMetadata(data: ClusterMetadata) {
      await writeFile(path.join(this.path, 'metadata.json'), JSON.stringify(data, null, 2), 'utf8');
   }
}
