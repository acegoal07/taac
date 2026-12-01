import { Args } from '@oclif/core';

import { validateName } from '../lib/util.js';

type NameArgOptions = {
   description?: string;
   required?: boolean;
};

const requiredNameArg = (description: string) =>
   Args.string({
      description,
      parse: async (value) => validateName(value),
      required: true
   });

const optionalNameArg = (description: string) =>
   Args.string({
      description,
      parse: async (value) => validateName(value),
      required: false
   });

type RequiredNameArg = ReturnType<typeof requiredNameArg>;
type OptionalNameArg = ReturnType<typeof optionalNameArg>;

export function nameArg(options?: NameArgOptions & { required?: true }): RequiredNameArg;
export function nameArg(options: NameArgOptions & { required: false }): OptionalNameArg;

export function nameArg(options: NameArgOptions = {}): OptionalNameArg | RequiredNameArg {
   const description = options.description ?? 'The name of the cluster';

   if (options.required === false) {
      return optionalNameArg(description);
   }

   return requiredNameArg(description);
}
