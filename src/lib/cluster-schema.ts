import z from 'zod';

export const nodeSchema = z.object({
   cores: z.number(),
   count: z.number(),
   memory: z.number()
});

export const clusterSchema = z.object({
   commands: z.array(z.string()),
   database: z.boolean(),
   module: z.string(),
   name: z.string(),
   nodes: z.array(nodeSchema)
});
