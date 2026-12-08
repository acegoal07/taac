import { Flags } from '@oclif/core';

export const formatFlag = (
   options: { default?: string; description?: string; options?: string[] } = {}
) =>
   Flags.string({
      char: 'F',
      default: options.default,
      description: options.description ?? 'How the data should be formatted',
      options: options.options
   });
