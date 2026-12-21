import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';

import { type ClusterData, clusterDataSchema } from './cluster-data-schemas.js';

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
      throw new Error(result.error.issues.map(({ message }) => message).join('\n'), {
         cause: result.error
      });
   }

   return result.data;
}
