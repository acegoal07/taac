/**
 * Parses an error to make it more readable
 * @param error The error to parse
 * @returns The parsed error
 */
export function handleClusterError(error: unknown): string {
   return error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : typeof error === 'object' && error && 'err' in error
          ? (error.err as string)
          : JSON.stringify(error, null, 2);
}
