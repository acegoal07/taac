import envPaths from 'env-paths';
import path from 'node:path';

/**
 * Gets the path to the CLI tools' assets
 * @param destination The additional layers for the end of the path
 * @returns The completed path
 */
export function pathToCLIAssets(...destination: string[]): string {
   return path.join(__dirname, '../assets', ...destination);
}

/**
 * Gets the path to the cluster folder created by the CLI
 * @param name The name of the cluster
 * @returns The completed path
 */
export function pathToCluster(name?: string): string {
   return path.join(envPaths('taac', { suffix: '' }).data, 'clusters', name ?? '');
}
