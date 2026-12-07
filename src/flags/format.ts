import { Flags } from '@oclif/core';

export const formatFlag = (
   options: { default?: string; description?: string; options?: string[] } = {}
) =>
   Flags.string({
      char: 'o',
      default: options.default,
      description: options.description ?? 'How the data should be formatted',
      options: options.options
   });
