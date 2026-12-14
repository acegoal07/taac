import { Flags } from '@oclif/core';

import { validateUser } from '../lib/util.js';

export const userFlag = (options: { default?: string; description?: string } = {}) =>
   Flags.string({
      char: 'u',
      default: options.default,
      description: options.description ?? 'The username of the user to use',
      parse: async (value) => validateUser(value)
   });
