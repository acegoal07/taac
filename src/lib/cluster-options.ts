/**
 * The cli settings for the options including defaults, choices, mins and maxes
 */
export const clusterOptions = {
   commands: {
      default: []
   },
   database: {
      default: false
   },
   defaultRunTime: {
      pattern: /^(?:\d+|\d+:\d{1,2}|\d+:\d{1,2}:\d{1,2}|\d+-\d+:\d{1,2}:\d{1,2})$/v
   },
   maxRunTime: {
      pattern: /^(?:\d+|\d+:\d{1,2}|\d+:\d{1,2}:\d{1,2}|\d+-\d+:\d{1,2}:\d{1,2})$/v
   },
   module: {
      default: 'lmod',
      options: ['em', 'lmod']
   },
   name: {
      default: 'taac',
      max: 25,
      pattern: /^[a-z0-9][a-z0-9_\-]*$/v
   },
   nodes: {
      count: {
         default: 1,
         max: 99,
         min: 1
      },
      cpus: {
         default: 1,
         min: 1
      },
      memory: {
         default: 1024,
         min: 1024
      },
      prefix: {
         default: 'node',
         max: 25,
         pattern: /^[a-z0-9][a-z0-9_\-]*$/v
      }
   },
   packages: {
      default: []
   },
   partitions: {
      default: {
         default: false
      },
      defaultRunTime: {
         pattern: /^(?:\d+|\d+:\d{1,2}|\d+:\d{1,2}:\d{1,2}|\d+-\d+:\d{1,2}:\d{1,2})$/v
      },
      maxRunTime: {
         pattern: /^(?:\d+|\d+:\d{1,2}|\d+:\d{1,2}:\d{1,2}|\d+-\d+:\d{1,2}:\d{1,2})$/v
      },
      name: {
         default: 'debug',
         max: 25,
         pattern: /^[a-z0-9][a-z0-9_\-]*$/v
      }
   },
   port: {
      default: 2200,
      max: 2300,
      min: 2200
   },
   preserve: {
      default: false
   },
   users: {
      sudo: {
         default: false
      },
      username: {
         default: 'dev',
         max: 25,
         pattern: /^[a-z0-9][a-z0-9]*$/v
      }
   }
};
