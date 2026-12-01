import { Flags } from '@oclif/core';

export const moduleFlag = (
   options: {
      default?: string;
      description?: string;
      options?: string[];
   } = {}
) =>
   Flags.string({
      char: 'l',
      default: options.default ?? 'lmod',
      description: options.description ?? 'The module loader type to use in the cluster',
      options: options.options ?? ['lmod', 'em']
   });
