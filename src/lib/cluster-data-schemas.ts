import z from 'zod';

import { clusterOptions } from './cluster-options.js';

export const userSchema = z.object({
   sudo: z.boolean().default(clusterOptions.users.sudo.default),
   username: z
      .string()
      .trim()
      .min(1)
      .max(clusterOptions.users.username.max)
      .regex(clusterOptions.users.username.pattern)
});

export const nodeSchema = z.object({
   count: z
      .int()
      .min(clusterOptions.nodes.count.min)
      .max(clusterOptions.nodes.count.max)
      .default(clusterOptions.nodes.count.default),
   cpus: z.int().min(clusterOptions.nodes.cpus.min).default(clusterOptions.nodes.cpus.default),
   memory: z
      .int()
      .min(clusterOptions.nodes.memory.min)
      .default(clusterOptions.nodes.memory.default),
   prefix: z
      .string()
      .trim()
      .min(1)
      .max(clusterOptions.nodes.prefix.max)
      .regex(clusterOptions.nodes.prefix.pattern)
});

export const partitionSchema = z.object({
   default: z.boolean().default(clusterOptions.partitions.default.default),
   defaultRuntime: z
      .string()
      .regex(clusterOptions.partitions.defaultRunTime.pattern, 'Invalid Slurm time format')
      .optional(),
   maxRuntime: z
      .string()
      .regex(clusterOptions.partitions.maxRunTime.pattern, 'Invalid Slurm time format')
      .optional(),
   name: z
      .string()
      .trim()
      .min(1)
      .max(clusterOptions.partitions.name.max)
      .regex(clusterOptions.partitions.name.pattern),
   nodes: z.array(z.string().trim().min(1)).min(1)
});

export const clusterDataSchema = z.object({
   commands: z.array(z.string().trim().min(1)).default([]),
   database: z.boolean().default(clusterOptions.database.default),
   defaultRuntime: z
      .string()
      .regex(clusterOptions.defaultRunTime.pattern, 'Invalid Slurm time format')
      .optional(),
   maxRuntime: z
      .string()
      .regex(clusterOptions.maxRunTime.pattern, 'Invalid Slurm time format')
      .optional(),
   module: z.enum(clusterOptions.module.options).default(clusterOptions.module.default),
   name: z.string().min(1).max(clusterOptions.name.max).regex(clusterOptions.name.pattern),
   nodes: nodeSchema.array().prefault([{ prefix: clusterOptions.nodes.prefix.default }]),
   packages: z.array(z.string().trim().min(1)).default(clusterOptions.packages.default),
   partitions: partitionSchema.array().min(1),
   port: z
      .int()
      .min(clusterOptions.port.min)
      .max(clusterOptions.port.max)
      .default(clusterOptions.port.default),
   users: userSchema
      .array()
      .min(1)
      .refine((users) => users.some((user) => user.sudo))
      .default([{ sudo: true, username: clusterOptions.users.username.default }])
});

export type ClusterData = z.infer<typeof clusterDataSchema>;
