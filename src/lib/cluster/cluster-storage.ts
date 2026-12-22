import { readFileSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type Cluster from './index.js';

import { type ClusterData, clusterDataSchema } from '../schema/cluster-data.js';
import { type ClusterMetadata, clusterMetadataSchema } from '../schema/cluster-metadata.js';

/**
 * Reads the cluster information from it's JSON file
 * @param cluster The cluster instance
 * @returns {ClusterData | undefined} The cluster options
 */
export function readClusterInfo(cluster: Cluster): ClusterData | undefined {
   try {
      const file = readFileSync(path.join(cluster.path, 'cluster'), 'utf8');
      const clusterData = clusterDataSchema.safeParse(JSON.parse(file));

      if (clusterData.success) {
         return clusterData.data;
      }
   } catch {
      return undefined;
   }

   return undefined;
}

/**
 * Reads the metadata file
 * @param cluster The cluster instance
 * @returns A promise resolving to the metadata
 */
export async function readClusterMetadata(cluster: Cluster): Promise<ClusterMetadata> {
   try {
      const file = await readFile(path.join(cluster.path, 'metadata.json'), 'utf8');
      const clusterMetadata = clusterMetadataSchema.safeParse(JSON.parse(file));

      if (clusterMetadata.success) {
         return clusterMetadata.data;
      }
   } catch {
      return clusterMetadataSchema.parse({});
   }

   return clusterMetadataSchema.parse({});
}

/**
 * Writes the metadata file
 * @param cluster The cluster instance
 * @param data The cluster metadata
 */
export async function writeClusterMetadata(cluster: Cluster, data: ClusterMetadata) {
   await writeFile(path.join(cluster.path, 'metadata.json'), JSON.stringify(data, null, 2), 'utf8');
}
