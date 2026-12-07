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
      packages: [],
      partition: {
         count: 1,
         cpus: 2,
         memory: 1024,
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
         cpus: 2,
         memory: 1024
      },
      port: 2200
   }
};
