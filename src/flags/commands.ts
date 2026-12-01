import { Flags } from '@oclif/core';

export const commandsFlag = (options: { default?: string[]; description?: string } = {}) =>
   Flags.string({
      char: 'f',
      default: options.default ?? [],
      delimiter: ',',
      description:
         options.description ?? 'Additional commands to run during the creation of the cluster',
      multiple: true
   });
