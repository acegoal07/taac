import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import z from 'zod';

import { type ClusterData, clusterSchema } from './cluster-schema.js';

export async function readAndValidateCompose(fileName: string): Promise<ClusterData> {
   let file: string;

   try {
      file = await readFile(path.resolve(fileName), 'utf8');
   } catch (error) {
      throw new Error(`Failed to read compose file: ${fileName}`, {
         cause: error
      });
   }

   let yaml: unknown;

   try {
      yaml = parseYaml(file);
   } catch (error) {
      throw new Error(`Failed to parse YAML in: ${fileName}`, {
         cause: error
      });
   }

   try {
      return clusterSchema.parse(yaml);
   } catch (error) {
      if (error instanceof z.ZodError) {
         throw new Error(`Invalid compose file: ${fileName}`, {
            cause: error
         });
      }

      throw error;
   }
}

export type ClusterValidation = {
   reason?: string;
   valid: boolean;
};

export function validateClusterData(data: ClusterData): ClusterValidation {
   const reasons: string[] = [];

   // Check for duplicate nodes
   const nodeList = data.nodes.flatMap((node) => {
      const nodes: string[] = [];

      for (let i = 0; i < node.count; i++) {
         nodes.push(`${node.prefix}${String(i + 1).padStart(2, '0')}`);
      }

      return nodes;
   });

   const duplicates = findDuplicates(nodeList);

   if (duplicates.length > 0) {
      reasons.push(`There are duplicate nodes in the nodelist: ${duplicates.join(', ')}`);
   }

   // Check that all nodes are a part of at least one partition
   const flattenedParitions = new Set(data.partitions.flatMap((partition) => partition.nodes));

   const nodesWithoutPartitions = nodeList.filter((value) => !flattenedParitions.has(value));
   if (nodesWithoutPartitions.length > 0) {
      reasons.push(
         `There are nodes that aren't in a partition: ${nodesWithoutPartitions.join(', ')}`
      );
   }

   // Check that partitions contain valid nodes
   const invalidPartitionNodes = [...flattenedParitions].filter(
      (value) => !nodeList.includes(value)
   );
   if (invalidPartitionNodes.length > 0) {
      reasons.push(
         `There are partitions that have invalid node names as their nodes: ${invalidPartitionNodes.join(', ')}`
      );
   }

   if (reasons.length > 0) {
      return {
         reason: reasons.join('\n'),
         valid: false
      };
   }

   return {
      valid: true
   };
}

function findDuplicates(arr: string[]): string[] {
   const seen = new Set<string>();
   const duplicates = new Set<string>();

   for (const node of arr) {
      if (seen.has(node)) {
         duplicates.add(node);
      }

      seen.add(node);
   }

   return [...duplicates];
}
