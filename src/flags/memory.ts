import { Flags } from '@oclif/core';

export const memoryFlag = (
   options: { default?: number; description?: string; max?: number; min?: number } = {}
) =>
   Flags.integer({
      char: 'm',
      default: options.default ?? 1024,
      description: options.description ?? 'How much memory will be given to each node',
      max: options.min ?? 4096,
      min: options.max ?? 1024
   });
