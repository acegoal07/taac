import { down, exec, type IDockerComposeResult, ps, stop, upAll } from 'docker-compose';
import { rm } from 'node:fs/promises';

import type Cluster from './index.js';

/**
 * Stop the cluster
 * @param cluster The cluster instance
 * @returns The async stop
 */
export async function stopCluster(cluster: Cluster): Promise<IDockerComposeResult> {
   return stop({ cwd: cluster.path });
}

/**
 * Starts up the cluster
 * @param cluster The cluster instance
 * @returns The async start
 */
export async function startCluster(cluster: Cluster): Promise<IDockerComposeResult> {
   const result = await upAll({ cwd: cluster.path });

   const data = await cluster.readMetadata();
   data.lastStarted = new Date();
   data.timesLaunched = (data.timesLaunched ?? 0) + 1;
   await cluster.writeMetadata(data);

   return result;
}

/**
 * Checks whether either a certain part of the cluster is running or
 * whether all of the cluster is running
 * @param cluster The cluster instance
 * @param target The part of the cluster to target
 * @returns Whether or not the cluster is running
 */
export async function clusterIsUp(cluster: Cluster, target = ''): Promise<boolean> {
   try {
      return (
         await ps({ commandOptions: ['--all', ...(target ? [target] : [])], cwd: cluster.path })
      ).data.services.some((service) => service.state.toLowerCase().startsWith('up'));
   } catch {
      return false;
   }
}

/**
 * Checks whether or not the specified node exists
 * @param cluster The cluster instance
 * @param node The name of the node
 * @returns Whether or not the node exists
 */
export async function clusterNodeExists(cluster: Cluster, node: string): Promise<boolean> {
   try {
      const nodeInformation = await ps({ commandOptions: ['--all', node], cwd: cluster.path });

      return nodeInformation.data.services.length > 0;
   } catch {
      return false;
   }
}

/**
 * Checks whether or not the specified node is running
 * @param cluster The cluster instance
 * @param node The name of the node
 * @returns Whether or not the node is up
 */
export async function clusterNodeStatus(cluster: Cluster, node: string): Promise<'down' | 'up'> {
   try {
      return (await ps({ commandOptions: [node], cwd: cluster.path })).data.services.some(
         (service) => service.state.toLowerCase().startsWith('up')
      )
         ? 'up'
         : 'down';
   } catch {
      return 'down';
   }
}

/**
 * Executes a command on the login node of the cluster
 * @param cluster The cluster instance
 * @param command The command to execute
 * @returns The outcome of the command
 */
export async function clusterExecCommand(
   cluster: Cluster,
   command: string
): Promise<IDockerComposeResult> {
   return exec('login', command, { cwd: cluster.path });
}

/**
 * Destroys the cluster, removes its files and deletes its images
 * @param cluster The cluster instance
 * @param shouldPreserveFiles whether or not to delete the cluster files (default: true)
 * @returns Whether the destroying of the cluster was successful
 */
export async function destroyCluster(
   cluster: Cluster,
   shouldPreserveFiles = true
): Promise<{ error: unknown; success: false } | { success: true }> {
   try {
      // Take down the cluster container and delete it
      await down({
         commandOptions: ['-v', ['--rmi', 'all']],
         cwd: cluster.path
      });

      if (!shouldPreserveFiles) {
         // Delete it's folder
         await rm(cluster.path, {
            force: true,
            recursive: true
         });
      }

      return { success: true };
   } catch (error) {
      return { error, success: false };
   }
}
