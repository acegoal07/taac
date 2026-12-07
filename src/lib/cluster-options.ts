/**
 * The cli settings for the options including defaults, choices, mins and maxes
 */
export const clusterOptions = {
   choices: {
      module: ['em', 'lmod']
   },
   defaults: {
      cpus: 2,
      memory: 1024,
      module: 'lmod',
      name: 'taac',
      nodes: 1,
      port: 2200,
      preserve: false
   },
   max: {
      port: 2300
   },
   min: {
      cpus: 1,
      memory: 1024,
      nodes: 1,
      port: 2200
   }
};
