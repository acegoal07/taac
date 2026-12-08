import { Flags } from '@oclif/core';

export const forceFlag = (options: { default?: boolean; description?: string } = {}) =>
   Flags.boolean({
      char: 'f',
      default: options.default,
      description: options.description ?? 'If the command should be forced'
   });
