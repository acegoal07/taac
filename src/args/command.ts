import { Args } from '@oclif/core';

type CommandArgOptions = {
   description?: string;
   required?: boolean;
};

const requiredCommandArg = (description: string) =>
   Args.string({
      description,
      required: true
   });

const optionalCommandArg = (description: string) =>
   Args.string({
      description,
      required: false
   });

type RequiredCommandArg = ReturnType<typeof requiredCommandArg>;
type OptionalCommandArg = ReturnType<typeof optionalCommandArg>;

export function commandArg(options?: CommandArgOptions & { required?: true }): RequiredCommandArg;
export function commandArg(options: CommandArgOptions & { required: false }): OptionalCommandArg;

export function commandArg(
   options: CommandArgOptions = {}
): OptionalCommandArg | RequiredCommandArg {
   const description = options.description ?? 'The command to execute';

   if (options.required === false) {
      return optionalCommandArg(description);
   }

   return requiredCommandArg(description);
}
