import { type Command, ux } from '@oclif/core';

import type Cluster from './cluster/index.js';

import { isDockerUp } from './util.js';

/**
 * Checks whether docker is running
 * @param context The command instance
 */
export async function checkDocker(context: Command): Promise<void> {
   ux.action.start('Checking docker');

   if (!(await isDockerUp())) {
      ux.action.stop(ux.colorize('red', 'Down'));
      context.error(ux.colorize('red', 'Docker needs to be running'));
   }

   ux.action.stop(ux.colorize('green', 'Running'));
}

/**
 * Checks whether the cluster exists
 * @param context The command instance
 * @param cluster The cluster to check
 * @param options The expected cluster state options
 * @param options.scope The scope to check the state of (default: 'cluster')
 * @param options.state The expected state of the cluster
 * @param options.stateMessage The message to display when the cluster is in the wrong state
 */
export async function checkCluster(
   context: Command,
   cluster: Cluster,
   options?: {
      scope?: 'cluster' | 'controller';
      state?: 'down' | 'up';
      stateMessage?: string;
   }
): Promise<void> {
   ux.action.start('Checking cluster');

   // Check that a cluster exists
   if (!cluster.exists()) {
      ux.action.stop(ux.colorize('yellow', 'Not Found'));
      context.error(ux.colorize('yellow', 'No cluster exists with that name\n'));
   }

   // Check the state of the cluster
   if (options?.state) {
      const isUp = await cluster.isUp(options.scope === 'controller' ? 'login' : '');

      if ((!isUp && options.state === 'up') || (isUp && options.state === 'down')) {
         ux.action.stop(ux.colorize('red', isUp ? 'Already Running' : 'Not Running'));
         context.error(
            ux.colorize(
               'red',
               options.stateMessage ??
                  (isUp
                     ? 'The cluster is already running\n'
                     : options.scope === 'controller'
                       ? "The cluster's controller isn't running\n"
                       : "The cluster isn't running\n")
            )
         );
      }
   }

   ux.action.stop(ux.colorize('green', 'Complete'));
}
