import { Flags } from '@oclif/core';

import { clusterOptions } from '../lib/cluster-options.js';

export const nodesFlag = (
   options: { default?: number; description?: string; max?: number; min?: number } = {}
) =>
   Flags.integer({
      char: 'k',
      default: options.default,
      description: 'How many nodes to give to the cluster',
      max: options.max,
      min: options.min ?? clusterOptions.min.nodes
   });
