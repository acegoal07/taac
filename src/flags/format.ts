import { Flags } from '@oclif/core';

export const formatFlag = (
   options: { default?: string; description?: string; options?: string[] } = {}
) =>
   Flags.string({
      char: 'o',
      default: options.default,
      description: options.description ?? 'How to display the cluster information',
      options: options.options
   });
