import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';

import { type ClusterData, clusterSchema } from './cluster-schema.js';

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

   const result = clusterSchema.safeParse(yaml);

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
   const nodeSet = new Set<string>();
   const duplicates = new Set<string>();

   for (const node of data.nodes) {
      for (let i = 0; i < node.count; i++) {
         const name = `${node.prefix}${String(i + 1).padStart(2, '0')}`;

         if (nodeSet.has(name)) {
            duplicates.add(name);
         }

         nodeSet.add(name);
      }
   }

   if (duplicates.size > 0) {
      reasons.push(`There are duplicate nodes in the nodelist: ${[...duplicates].join(', ')}`);
   }

   // Collect partition nodes
   const partitionNodes = new Set(data.partitions.flatMap((partition) => partition.nodes));

   // Check that all nodes belong to at least one partition
   const nodesWithoutPartitions = nodeSet.difference(partitionNodes);

   if (nodesWithoutPartitions.size > 0) {
      reasons.push(
         `There are nodes that aren't in a partition: ${[...nodesWithoutPartitions].join(', ')}`
      );
   }

   // Check that partitions only contain valid nodes
   const invalidPartitionNodes = partitionNodes.difference(nodeSet);

   if (invalidPartitionNodes.size > 0) {
      reasons.push(
         `There are partitions that have invalid node names as their nodes: ${[...invalidPartitionNodes].join(', ')}`
      );
   }

   if (reasons.length > 0) {
      return {
         reason: reasons.join('\n'),
         valid: false
      };
   }

   return { valid: true };
}
