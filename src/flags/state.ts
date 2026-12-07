import { Flags } from '@oclif/core';

export const stateFlag = (options: { description?: string; options?: string[] } = {}) =>
   Flags.string({
      char: 's',
      description: options.description ?? 'The state of the cluster',
      options: options.options
   });
