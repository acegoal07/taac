import { Flags } from '@oclif/core';

export const cpusFlag = (
   options: { default?: number; description?: string; max?: number; min?: number } = {}
) =>
   Flags.integer({
      char: 'c',
      default: options.default ?? 2,
      description: options.description ?? 'How many CPUs to give each node',
      max: options.max ?? 4,
      min: options.min ?? 1
   });
