import Dockerode from 'dockerode';
import { appendFile, chmod, writeFile } from 'node:fs/promises';
import { utils } from 'ssh2';

import { clusterOptions } from './cluster-options.js';

/**
 * Creates the name of a node using its index and has option for more padding before the number
 * @param index The position of the node name
 * @returns The created node name
 */
export function createNodeName(index: number, partition: string): string {
   return `${partition}${String(index).padStart(2, '0')}`;
}

/**
 * Handles creating a cluster key pair
 * @param authorizedKeysPath The path to authorised keys
 * @param destination the destination of the keys (Shouldn't include file extensions as it'll be used for both public and private key)
 * @returns The generated keyPair
 */
export async function createKeyPair(
   authorizedKeysPath: string,
   destination: string
): Promise<{ private: string; public: string }> {
   const keyPair = utils.generateKeyPairSync('ed25519');

   await writeFile(`${destination}.pub`, keyPair.public);
   await chmod(`${destination}.pub`, 0o644);

   await writeFile(destination, keyPair.private);
   await chmod(destination, 0o600);

   await appendFile(authorizedKeysPath, `${keyPair.public} \n`);

   return keyPair;
}

/**
 * Checks whether or not docker is running on the system
 * @returns Whether or not docker is running
 */
export async function isDockerUp(): Promise<boolean> {
   try {
      await new Dockerode().ping();
      return true;
   } catch {
      return false;
   }
}

/**
 * Validates the clusters name
 * @param value The name to validate
 * @returns The validated name
 */
export function validateName(value: string): string {
   if (value.length === 0) {
      throw new Error('The name cannot be empty');
   }

   if (value.length > clusterOptions.name.max) {
      throw new Error(`The name cannot be more than ${clusterOptions.name.max} characters`);
   }

   if (!clusterOptions.name.pattern.test(value)) {
      throw new Error(
         'The name must start with a lowercase letter or number and contain only lowercase letters, numbers, hyphens, and underscores'
      );
   }

   return value;
}

/**
 * Validates the username
 * @param value The username to validate
 * @returns The validated name
 */
export function validateUser(value: string): string {
   if (value.length === 0) {
      throw new Error('The username cannot be empty');
   }

   if (value.length > clusterOptions.users.username.max) {
      throw new Error(
         `The username cannot be more than ${clusterOptions.users.username.max} characters`
      );
   }

   if (!clusterOptions.users.username.pattern.test(value)) {
      throw new Error(
         'The username must start with a lowercase letter or number and contain only lowercase letters and numbers'
      );
   }

   return value;
}
