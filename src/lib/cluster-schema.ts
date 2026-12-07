import z from 'zod';

export const partitionSchema = z.object({
   count: z.number(),
   cpus: z.number(),
   memory: z.number(),
   name: z.string()
});

export const clusterSchema = z.object({
   commands: z.array(z.string()),
   database: z.boolean(),
   module: z.string(),
   name: z.string(),
   packages: z.array(z.string()),
   partitions: z.array(partitionSchema),
   port: z.number()
});

export type ClusterData = z.infer<typeof clusterSchema>;
