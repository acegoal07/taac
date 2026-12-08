import { Flags } from '@oclif/core';

export const autostartFlag = (options: { default?: boolean; descriptions?: string } = {}) =>
   Flags.boolean({
      char: 'a',
      default: options.default,
      description: options.descriptions ?? 'whether to autostart the cluster'
   });
