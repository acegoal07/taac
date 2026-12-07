import z from 'zod';

export const partitionSchema = z.object({
   count: z.number().default(1),
   cpus: z.number().default(1),
   memory: z.number().default(1024),
   name: z.string()
});

export const clusterSchema = z.object({
   commands: z.array(z.string()).default([]),
   database: z.boolean().default(false),
   module: z.string().default('lmod'),
   name: z.string(),
   packages: z.array(z.string()).default([]),
   partitions: z.array(partitionSchema).prefault([{ name: 'debug' }]),
   port: z.number().default(2200)
});

export type ClusterData = z.infer<typeof clusterSchema>;
