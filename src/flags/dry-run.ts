import { Flags } from '@oclif/core';

export const dryRunFlag = (options: { default?: boolean; description?: string } = {}) =>
   Flags.boolean({
      allowNo: true,
      char: 'D',
      default: options.default,
      description: options.description ?? 'If the command should be run as a dry run'
   });
