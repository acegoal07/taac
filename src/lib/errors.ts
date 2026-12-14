/**
 * Parses an error to make it more readable
 * @param error The error to parse
 * @returns The parsed error
 */
export function handleClusterError(error: unknown): string {
   if (error instanceof Error) {
      return error.message;
   }

   if (typeof error === 'string') {
      return error;
   }

   if (typeof error === 'object' && error && 'err' in error) {
      return error.err as string;
   }

   return JSON.stringify(error, null, 2) ?? String(error);
}
