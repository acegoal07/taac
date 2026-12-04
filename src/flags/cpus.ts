import { Flags } from '@oclif/core';

import { clusterOptions } from '../lib/cluster-options.js';

export const cpusFlag = (
   options: { default?: number; description?: string; max?: number; min?: number } = {}
) =>
   Flags.integer({
      char: 'c',
      default: options.default,
      description: options.description ?? 'How many CPUs to give each node',
      min: options.min ?? clusterOptions.min.cpus
   });
