import { Flags } from '@oclif/core';

export const autostartFlag = (options: { default?: boolean; description?: string } = {}) =>
   Flags.boolean({
      char: 'a',
      default: options.default,
      description: options.description ?? 'Whether to autostart the cluster'
   });
