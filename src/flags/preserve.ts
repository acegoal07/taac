import { Flags } from '@oclif/core';

export const preserveFlag = (options: { default?: boolean; description?: string } = {}) =>
   Flags.boolean({
      char: 'x',
      default: options.default,
      description: options.description ?? 'Preserve cluster files so it can be booted again'
   });
