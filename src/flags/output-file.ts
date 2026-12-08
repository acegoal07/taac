import { Flags } from '@oclif/core';

export const outputFlag = (options: { default?: string | undefined; description?: string } = {}) =>
   Flags.file({
      char: 'o',
      default: options.default,
      description: options.description ?? 'The output file'
   });
