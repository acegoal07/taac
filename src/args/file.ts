import { Args } from '@oclif/core';

type FileArgOptions = {
   description?: string;
   required?: boolean;
};

const requiredFileArg = (description: string) =>
   Args.file({
      description,
      exists: true,
      required: true
   });

const optionalFileArg = (description: string) =>
   Args.file({
      description,
      exists: true,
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
