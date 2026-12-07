import z from 'zod';

import { clusterOptions } from './cluster-options.js';

export const partitionSchema = z.object({
   count: z
      .number()
      .min(clusterOptions.min.partition.count)
      .default(clusterOptions.defaults.partition.count),
   cpus: z
      .number()
      .min(clusterOptions.min.partition.cpus)
      .default(clusterOptions.defaults.partition.cpus),
   memory: z
      .number()
      .min(clusterOptions.min.partition.memory)
      .default(clusterOptions.defaults.partition.memory),
   name: z.string()
});

export const clusterSchema = z.object({
   commands: z.array(z.string()).default([]),
   database: z.boolean().default(clusterOptions.defaults.database),
   module: z.string().default(clusterOptions.defaults.module),
   name: z.string(),
   packages: z.array(z.string()).default(clusterOptions.defaults.packages),
   partitions: z
      .array(partitionSchema)
      .prefault([{ name: clusterOptions.defaults.partition.name }]),
   port: z
      .number()
      .min(clusterOptions.min.port)
      .max(clusterOptions.max.port)
      .default(clusterOptions.defaults.port)
});

export type ClusterData = z.infer<typeof clusterSchema>;
