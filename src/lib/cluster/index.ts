import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { pathToCluster } from '../paths.js';
import { type ClusterData } from '../schema/cluster-data.js';
import { type ClusterMetadata } from '../schema/cluster-metadata.js';
import { createCluster } from './cluster-provisioner.js';
import {
   clusterExecCommand,
   clusterIsUp,
   clusterNodeExists,
   clusterNodeStatus,
   destroyCluster,
   startCluster,
   stopCluster
} from './cluster-runtime.js';
import { readClusterInfo, readClusterMetadata, writeClusterMetadata } from './cluster-storage.js';

/**
 * An instance of a cluster used for management and control
 */
export default class Cluster {
   public readonly name: string;
   public readonly path: string;
   private options: ClusterData | undefined;

   /**
    * Creates the cluster class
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
      username ??= this.options?.users.find((value) => value.sudo)?.username;

      if (!username || !this.hasUser(username)) {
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
    * Creates all the cluster's information
    * @param options The cluster options
    * @returns Whether or not the creation was successful
    */
   async create(options: ClusterData) {
      const created = await createCluster(this, options);

      if (created.success) {
         this.options = options;
      }

      return created;
   }

   /**
    * Destroys the cluster, removes its files and deletes it's images
    * @param shouldPreserveFiles whether or not to delete the cluster files (default: true)
    * @returns Whether the destroying of the cluster was successful
    */
   async destroy(shouldPreserveFiles = true) {
      const destroyed = await destroyCluster(this, shouldPreserveFiles);

      if (!shouldPreserveFiles && destroyed.success) {
         this.options = undefined;
      }

      return destroyed;
   }

   /**
    * Returns all the options from the cluster
    * @returns The cluster's information
    */
   dumpInfo() {
      return this.options;
   }

   /**
    * Executes a command on the login node of the cluster
    * @param command The command to execute
    * @returns The outcome of the command
    */
   async execCommand(command: string) {
      return clusterExecCommand(this, command);
   }

   /**
    * Checks whether the cluster exists or not
    * @returns Whether or not the cluster exists
    */
   exists() {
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
    * Checks whether either a certain part of the cluster is running or
    * whether all of the cluster is running
    * @param target The part of the cluster to target
    * @returns Whether or not the cluster is running
    */
   async isUp(target = '') {
      return clusterIsUp(this, target);
   }

   /**
    * Checks whether or not the specified node exists
    * @param node The name of the node
    * @returns Whether or not the node exists
    */
   async nodeExists(node: string) {
      return clusterNodeExists(this, node);
   }

   /**
    * Checks whether or not the specified node exists
    * @param node The name of the node
    * @returns Whether or not the node exists
    */
   async nodeStatus(node: string) {
      return clusterNodeStatus(this, node);
   }

   /**
    * Reads the cluster information from it's JSON file
    * @returns The cluster options
    */
   readInfo() {
      return readClusterInfo(this);
   }

   /**
    * Reads the metadata file
    * @returns A promise resolving to the metadata
    */
   async readMetadata() {
      return readClusterMetadata(this);
   }

   /**
    * Starts up the cluster
    * @returns The async start
    */
   async start() {
      return startCluster(this);
   }

   /**
    * Stop the cluster
    * @returns The async stop
    */
   async stop() {
      return stopCluster(this);
   }

   /**
    * Writes the metadata file
    * @param data The cluster metadata
    */
   async writeMetadata(data: ClusterMetadata) {
      return writeClusterMetadata(this, data);
   }
}
