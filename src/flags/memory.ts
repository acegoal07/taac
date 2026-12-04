import { Flags } from '@oclif/core';

import { clusterOptions } from '../lib/cluster-options.js';

export const memoryFlag = (
   options: { default?: number; description?: string; max?: number; min?: number } = {}
) =>
   Flags.integer({
      char: 'm',
      default: options.default,
      description: options.description ?? 'How much memory will be given to each node',
      max: options.max,
      min: options.min ?? clusterOptions.min.memory
   });
