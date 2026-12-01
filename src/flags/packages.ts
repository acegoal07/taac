import { Flags } from '@oclif/core';

export const packagesFlag = (options: { default?: string[]; description?: string } = {}) =>
   Flags.string({
      char: 'e',
      default: options.default ?? [],
      delimiter: ',',
      description:
         options.description ??
         'A command separated list of packages to install when setting up the cluster',
      multiple: true
   });
