import { Flags } from '@oclif/core';

import { clusterOptions } from '../lib/cluster-options.js';

export const moduleFlag = (
   options: {
      default?: string;
      description?: string;
      options?: string[];
   } = {}
) =>
   Flags.string({
      char: 'l',
      default: options.default,
      description: options.description ?? 'The module loader type to use in the cluster',
      options: options.options ?? clusterOptions.choices.module
   });
