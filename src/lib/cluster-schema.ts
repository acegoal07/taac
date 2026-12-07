import z from 'zod';

import { clusterOptions } from './cluster-options.js';

export const nodeSchema = z.object({
   count: z
      .number()
      .min(clusterOptions.min.partition.count)
      .default(clusterOptions.defaults.node.count),
   cpus: z
      .number()
      .min(clusterOptions.min.partition.cpus)
      .default(clusterOptions.defaults.node.cpus),
   memory: z
      .number()
      .min(clusterOptions.min.partition.memory)
      .default(clusterOptions.defaults.node.memory),
   prefix: z.string()
});

export const partitionSchema = z.object({
   default: z.boolean().default(clusterOptions.defaults.partition.default),
   name: z.string(),
   nodes: z.array(z.string())
});

export const clusterSchema = z.object({
   commands: z.array(z.string()).default([]),
   database: z.boolean().default(clusterOptions.defaults.database),
   module: z.string().default(clusterOptions.defaults.module),
   name: z.string(),
   nodes: z.array(nodeSchema).prefault([{ prefix: clusterOptions.defaults.node.prefix }]),
   packages: z.array(z.string()).default(clusterOptions.defaults.packages),
   partitions: z.array(partitionSchema),
   port: z
      .number()
      .min(clusterOptions.min.port)
      .max(clusterOptions.max.port)
      .default(clusterOptions.defaults.port)
});

export type ClusterData = z.infer<typeof clusterSchema>;
