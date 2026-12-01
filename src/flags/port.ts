import { Flags } from '@oclif/core';

export const portFlag = (
   options: { default?: number; description?: string; max?: number; min?: number } = {}
) =>
   Flags.integer({
      char: 'p',
      default: options.default,
      description: options.description ?? 'Which port to use for the SSH',
      max: options.max,
      min: options.max
   });
