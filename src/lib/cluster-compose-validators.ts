import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';

import { type ClusterData, clusterDataSchema } from './cluster-data-schemas.js';
import { createNodeName } from './util.js';

/**
 * Reads and validates the cluster schema
 * @param filePath The filepath of the file to validate
 * @returns The cluster information
 */
export async function readAndValidateCompose(filePath: string): Promise<ClusterData> {
   let file: string;

   try {
      file = await readFile(path.resolve(filePath), 'utf8');
   } catch (error) {
      throw new Error(`Failed to read compose file: ${filePath}`, {
         cause: error
      });
   }

   let yaml: unknown;

   try {
      yaml = parseYaml(file);
   } catch (error) {
      throw new Error(`Failed to parse YAML in: ${filePath}`, {
         cause: error
      });
   }

   const result = clusterDataSchema.safeParse(yaml);

   if (!result.success) {
      throw new Error(`Invalid compose file: ${filePath}`, {
         cause: result.error
      });
   }

   return result.data;
}

/**
 * Validates the cluster information
 * @param data The data to validate
 * @returns The results from the validation
 */
export function validateClusterData(data: ClusterData): {
   reason?: string;
   valid: boolean;
} {
   const reasons: string[] = [];

   // Generate nodes and check for duplicates
   const nodeNames = new Set<string>();

   // Gather node information
   for (const node of data.nodes) {
      for (let i = 0; i < node.count; i++) {
         nodeNames.add(createNodeName(i + 1, node.prefix));
      }
   }

   // Check partitions
   const partitionNodes = new Set(data.partitions.flatMap((partition) => partition.nodes));

   // Check that there is no nodes without a partition
   const nodesWithoutPartitions = nodeNames.difference(partitionNodes);

   if (nodesWithoutPartitions.size > 0) {
      reasons.push(
         `There are nodes that aren't in a partition: ${[...nodesWithoutPartitions].join(', ')}`
      );
   }

   // Check that partitions only contain valid nodes
   const invalidPartitionNodes = partitionNodes.difference(nodeNames);

   if (invalidPartitionNodes.size > 0) {
      reasons.push(
         `There are partitions that have invalid node names as their nodes: ${[...invalidPartitionNodes].join(', ')}`
      );
   }

   // If there are any reasons return that its not valid and its reason
   if (reasons.length > 0) {
      return {
         reason: reasons.join('\n'),
         valid: false
      };
   }

   return { valid: true };
}
