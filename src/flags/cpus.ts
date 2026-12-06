import { Flags } from '@oclif/core';

export const cpusFlag = (
   options: { default?: number; description?: string; max?: number; min?: number } = {}
) =>
   Flags.integer({
      char: 'c',
      default: options.default,
      description: options.description ?? 'How many CPUs to give each node',
      min: options.min
   });
