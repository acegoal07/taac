import { Flags } from '@oclif/core';

export const databaseFlag = (options: { default?: boolean; description?: string } = {}) =>
   Flags.boolean({
      allowNo: true,
      char: 'd',
      default: options.default,
      description:
         options.description ?? 'Whether or not a database should be setup for the cluster'
   });
