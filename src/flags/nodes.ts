import { Flags } from '@oclif/core';

export const nodesFlag = (options: { default?: number; description?: string; min?: number } = {}) =>
   Flags.integer({
      char: 'k',
      default: options.default,
      description: 'How many nodes to give to the cluster',
      min: options.min
   });
