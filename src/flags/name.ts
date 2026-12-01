import { Flags } from '@oclif/core';

import { validateName } from '../lib/util.js';

export const nameFlag = (options: { default?: string; description?: string } = {}) =>
   Flags.string({
      char: 'n',
      default: options.default ?? 'taac',
      description: options.description ?? 'The name of the cluster',
      parse: async (value) => validateName(value)
   });
