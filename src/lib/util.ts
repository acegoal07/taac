import Dockerode from 'dockerode';
import { appendFileSync, chmodSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { utils } from 'ssh2';

/**
 * Creates the name of a node using it's index and has option for more padding before the number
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
export function createKeyPair(
   authorizedKeysPath: string,
   destination: string
): { private: string; public: string } {
   const keyPair = utils.generateKeyPairSync('ed25519');

   writeFileSync(`${destination}.pub`, keyPair.public);
   chmodSync(`${destination}.pub`, 0o644);

   writeFileSync(destination, keyPair.private);
   chmodSync(destination, 0o600);

   appendFileSync(authorizedKeysPath, `${keyPair.public} \n`);

   return keyPair;
}

/**
 * Checks whether or not docker is running on the system
 * @returns Whether or not docker is running
 */
export async function dockerUp(): Promise<boolean> {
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
   const trimmed = value.trim();

   if (trimmed.length === 0) {
      throw new Error('The name cannot be empty');
   }

   if (trimmed.length > 25) {
      throw new Error('The name cannot be more than 25 characters');
   }

   if (!/^[a-zA-Z0-9_ \-]+$/v.test(trimmed)) {
      throw new Error(
         'The name may only contain letters, numbers, spaces, hyphens, and underscores'
      );
   }

   return trimmed;
}

export function validateFilePath(value: string): string {
   const trimmed = value.trim();

   if (trimmed.length === 0) {
      throw new Error('The file name cannot be empty');
   }

   if (trimmed.includes('\0')) {
      throw new Error('File path contains invalid characters');
   }

   const parsed = path.parse(trimmed);

   if (!parsed.base || parsed.base === '.' || parsed.base === '..') {
      throw new Error('Invalid file name');
   }

   return trimmed;
}
