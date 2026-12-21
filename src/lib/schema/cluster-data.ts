import z from 'zod';

import { clusterOptions } from '../cluster-options.js';
import { createNodeName } from '../util.js';

export const userSchema = z
   .object({
      sudo: z.boolean().default(clusterOptions.users.sudo.default),
      username: z
         .string()
         .trim()
         .min(1, 'The username must be at least 1 character long')
         .max(
            clusterOptions.users.username.max,
            `The username can only be ${clusterOptions.users.username.max} characters long`
         )
         .regex(clusterOptions.users.username.pattern, 'Invalid username')
   })
   .strict();

export const nodeSchema = z
   .object({
      count: z
         .int()
         .min(
            clusterOptions.nodes.count.min,
            `Node count requires a minimum of ${clusterOptions.nodes.count.min}`
         )
         .max(
            clusterOptions.nodes.count.max,
            `Node count has a limit of ${clusterOptions.nodes.count.max}`
         )
         .default(clusterOptions.nodes.count.default),
      cpus: z
         .int()
         .min(
            clusterOptions.nodes.cpus.min,
            `Node CPUs must be at least ${clusterOptions.nodes.cpus.min}`
         )
         .default(clusterOptions.nodes.cpus.default),
      memory: z
         .int()
         .min(
            clusterOptions.nodes.memory.min,
            `Node memory must be at least ${clusterOptions.nodes.memory.min} MBs`
         )
         .default(clusterOptions.nodes.memory.default),
      prefix: z
         .string()
         .trim()
         .min(1, 'Node prefix must be at least 1 character long')
         .max(
            clusterOptions.nodes.prefix.max,
            `Node prefix can only be ${clusterOptions.nodes.prefix.max} characters long`
         )
         .regex(clusterOptions.nodes.prefix.pattern, 'Invalid node prefix')
   })
   .strict();

export const partitionSchema = z
   .object({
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
         .min(1, 'The partition name must be at least 1 character long')
         .max(
            clusterOptions.partitions.name.max,
            `The partition name can only be ${clusterOptions.partitions.name.max} characters long`
         )
         .regex(clusterOptions.partitions.name.pattern, 'Invalid partition name'),
      nodes: z
         .array(z.string().trim().min(1, 'Node names must be at least 1 character long'))
         .min(1, 'There must be at least one node per partition')
   })
   .strict();

export const clusterDataSchema = z
   .object({
      commands: z.array(z.string().trim().min(1)).default([]),
      database: z.boolean().default(clusterOptions.database.default),
      module: z.enum(clusterOptions.module.options).default(clusterOptions.module.default),
      name: z
         .string()
         .trim()
         .min(1, 'The cluster name must be at least 1 character long')
         .max(
            clusterOptions.name.max,
            `The cluster name can only be ${clusterOptions.name.max} characters long`
         )
         .regex(clusterOptions.name.pattern, 'Invalid cluster name'),
      nodes: nodeSchema
         .array()
         .prefault([{ prefix: clusterOptions.nodes.prefix.default }])
         .refine(
            (nodes) => new Set(nodes.map(({ prefix }) => prefix)).size === nodes.length,
            'All node prefixes must be unique'
         ),
      packages: z.array(z.string().trim().min(1)).default(clusterOptions.packages.default),
      partitions: partitionSchema
         .array()
         .min(1, 'There must be at least 1 partition')
         .refine(
            (partitions) => new Set(partitions.map(({ name }) => name)).size === partitions.length,
            'All partition names must be unique'
         ),
      port: z
         .int()
         .min(clusterOptions.port.min, `The minimum port number is ${clusterOptions.port.min}`)
         .max(clusterOptions.port.max, `The max port number is ${clusterOptions.port.max}`)
         .default(clusterOptions.port.default),
      users: userSchema
         .array()
         .min(1, 'There must be at least 1 user')
         .refine((users) => users.some((user) => user.sudo), 'There must be at least 1 sudo user')
         .refine(
            (users) => new Set(users.map(({ username }) => username)).size === users.length,
            'All usernames must be unique'
         )
         .default([{ sudo: true, username: clusterOptions.users.username.default }])
   })
   .strict()
   .superRefine((data, ctx) => {
      const nodeNames = new Set<string>();

      for (const node of data.nodes) {
         for (let i = 0; i < node.count; i++) {
            nodeNames.add(createNodeName(i + 1, node.prefix));
         }
      }

      const partitionNodes = new Set(data.partitions.flatMap((partition) => partition.nodes));
      const nodesWithoutPartitions = nodeNames.difference(partitionNodes);
      const invalidPartitionNodes = partitionNodes.difference(nodeNames);

      if (nodesWithoutPartitions.size > 0) {
         ctx.addIssue({
            code: 'custom',
            message: `There are nodes that aren't in a partition: ${[...nodesWithoutPartitions].join(', ')}`
         });
      }

      if (invalidPartitionNodes.size > 0) {
         ctx.addIssue({
            code: 'custom',
            message: `There are partitions that have invalid node names as their nodes: ${[...invalidPartitionNodes].join(', ')}`
         });
      }
   });

export type ClusterData = z.infer<typeof clusterDataSchema>;
