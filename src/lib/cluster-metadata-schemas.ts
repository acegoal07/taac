import { z } from 'zod';

export const clusterMetadataSchema = z.object({
   createdAt: z.coerce.date().default(() => new Date()),
   lastStarted: z.coerce.date().nullable().default(null),
   timesLaunched: z.int().min(0).default(0)
});

export type ClusterMetadata = z.infer<typeof clusterMetadataSchema>;
