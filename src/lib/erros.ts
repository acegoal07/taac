export function handleClusterError(error: unknown) {
   return error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : typeof error === 'object' && error && 'err' in error
          ? (error.err as string)
          : JSON.stringify(error, null, 2);
}
