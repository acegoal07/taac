import { Args } from '@oclif/core';

import { validateFilePath } from '../lib/util.js';

type FileArgOptions = {
   description?: string;
   required?: boolean;
};

const requiredFileArg = (description: string) =>
   Args.string({
      description,
      parse: async (value) => validateFilePath(value),
      required: true
   });

const optionalFileArg = (description: string) =>
   Args.string({
      description,
      parse: async (value) => validateFilePath(value),
      required: false
   });

type RequiredFileArg = ReturnType<typeof requiredFileArg>;
type OptionalFileArg = ReturnType<typeof optionalFileArg>;

export function fileArg(options?: FileArgOptions & { required?: true }): RequiredFileArg;
export function fileArg(options: FileArgOptions & { required: false }): OptionalFileArg;

export function fileArg(options: FileArgOptions = {}): OptionalFileArg | RequiredFileArg {
   const description = options.description ?? 'The file path';

   if (options.required === false) {
      return optionalFileArg(description);
   }

   return requiredFileArg(description);
}
