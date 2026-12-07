/**
 * The cli settings for the options including defaults, choices, mins and maxes
 */
export const clusterOptions = {
   choices: {
      module: ['em', 'lmod']
   },
   defaults: {
      database: false,
      module: 'lmod',
      name: 'taac',
      node: {
         count: 1,
         cpus: 1,
         memory: 1024,
         prefix: 'node'
      },
      packages: [],
      partition: {
         default: false,
         name: 'debug'
      },
      port: 2200,
      preserve: false
   },
   max: {
      port: 2300
   },
   min: {
      partition: {
         count: 1,
         cpus: 1,
         memory: 1024
      },
      port: 2200
   }
};
