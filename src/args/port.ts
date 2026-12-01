import { Args } from '@oclif/core';

type PortArgOptions = {
   description?: string;
   max?: number;
   min?: number;
   required?: boolean;
};

const requiredPortArg = (description: string, min?: number, max?: number) =>
   Args.integer({
      description,
      max,
      min,
      required: true
   });

const optionalPortArg = (description: string, min?: number, max?: number) =>
   Args.integer({
      description,
      max,
      min,
      required: false
   });

type RequiredNameArg = ReturnType<typeof requiredPortArg>;
type OptionalNameArg = ReturnType<typeof optionalPortArg>;

export function portArg(options?: PortArgOptions & { required?: true }): RequiredNameArg;
export function portArg(options: PortArgOptions & { required: false }): OptionalNameArg;

export function portArg(options: PortArgOptions = {}): OptionalNameArg | RequiredNameArg {
   const description = options.description ?? 'The port number';

   if (options.required === false) {
      return optionalPortArg(description, options.min, options.max);
   }

   return requiredPortArg(description, options.min, options.max);
}
