<div align="center">

   <Img src="./logo.webp" alt="NPM version" style="max-width: 400px; height: auto;" />

---

  <a href="https://www.npmjs.com/package/@acegoal07/taac">
    <img src="https://img.shields.io/npm/v/@acegoal07/taac?style=for-the-badge&logo=npm" alt="NPM version" />
  </a>
  <a href="https://www.npmjs.com/package/@acegoal07/taac">
    <img src="https://img.shields.io/npm/dw/%40acegoal07%2Ftaac?style=for-the-badge&logo=npm" alt="NPM downloads" />
  </a>
  <a href="https://github.com/acegoal07/taac">
    <img src="https://img.shields.io/github/stars/acegoal07/taac?style=for-the-badge&logo=github" alt="GitHub stars" />
  </a>
  <a href="https://github.com/acegoal07/taac/issues">
    <img src="https://img.shields.io/github/issues/acegoal07/taac?style=for-the-badge&logo=github" alt="GitHub issues" />
  </a>
  <a href="https://github.com/acegoal07/taac/graphs/contributors">
    <img src="https://img.shields.io/github/contributors/acegoal07/taac?style=for-the-badge&logo=github" alt="GitHub contributors" />
  </a>

---

[View on NPM](https://www.npmjs.com/package/@acegoal07/taac)
| [Getting Started](./getting-started.md)

---

</div>

taac is a CLI tool that allows users to create test clusters using docker. It offers the ability to customise the clusters, manage the created clusters, and access them all from within the CLI.

## Requirements:

- `Node.js v24 or higher`
- `Docker installed and running`

## Versions used:

- `rockylinux:10`
- `slurm:26.11.0`

## How to install:

```sh
npm i -g @acegoal07/taac
```

## Cluster Compose:

For more complex cluster specifications, use `cluster:compose`. This takes in a YAML file, and creates a cluster from it.

The following is the structure of the compose file with example values:

cluster-compose.yaml

```yaml
name: compose-test
nodes:
  - prefix: node
    count: 1
    cpus: 1
    memory: 1024
partitions:
  - name: debug
    default: true
    nodes:
      - node01
    maxRuntime: "10:00:00"
    defaultRuntime: "1:00:00"
users:
  - username: dev
    sudo: true
  - username: user
    sudo: false
maxRuntime: "20:00:00"
defaultRuntime: "2:00:00"
database: false
commands: []
packages: []
module: lmod
port: 2200
```

### Compose file fields

#### Top level (Cluster)

| Field | Required | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `name` | Yes | string | - | Name of the cluster. Max 25 characters, lowercase letters/numbers with `-` and `_` after the first character (`^[a-z0-9][a-z0-9_-]*$`). |
| `nodes` | No | list | `[{ prefix: node }]` | List of node groups to create, see [Node group](#node-group). If omitted a single node group with the default prefix is used. |
| `partitions` | Yes | list | - | At least one partition, see [Partition](#partition). Partition nodes must match the generated node names and every node must be in a partition. |
| `users` | No | list | `[{ username: dev, sudo: true }]` | List of users to create, see [User](#user). If omitted a single sudo `dev` user is created. When provided, at least one must have `sudo: true` and usernames must be unique. |
| `maxRuntime` | No | string | *(null)* | Cluster wide maximum runtime limit, one of: minutes (`30`), `MM:SS` (`10:30`), `HH:MM:SS` (`20:00:00`) or `D-HH:MM:SS` (`2-12:00:00`). |
| `defaultRuntime` | No | string | *(null)* | Cluster wide default runtime, same formats as `maxRuntime`. |
| `database` | No | boolean | `false` | Whether a database should be setup for the cluster (required for accounting). |
| `commands` | No | list | `[]` | Additional commands to run during the creation of the cluster. |
| `packages` | No | list | `[]` | List of packages to install when setting up the cluster. |
| `module` | No | enum | `lmod` | Module loader to use in the cluster, either `em` or `lmod`. |
| `port` | No | int | `2200` | Port used for SSH into the login node, must be between 2200 and 2300. |

#### Node group

Each entry in `nodes` defines a group of nodes with a shared prefix.

| Field | Required | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `prefix` | Yes | string | - | Prefix for the node names, numbered nodes are created as `<prefix><nn>`. Max 25 characters, lowercase letters/numbers with `-` and `_` after the first character. |
| `count` | No | int | `1` | How many nodes to create in this group, between 1 and 99. |
| `cpus` | No | int | `1` | CPUs given to each node in the group, minimum 1. |
| `memory` | No | int | `1024` | Memory (MB) given to each node in the group, minimum 1024. |

#### Partition

Each entry in `partitions` defines a single Slurm partition.

| Field | Required | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `name` | Yes | string | - | Partition name. Max 25 characters, lowercase letters/numbers with `-` and `_` after the first character. |
| `nodes` | Yes | list | - | At least one node name to include in the partition. |
| `default` | No | boolean | `false` | Whether this is the partition jobs are submitted to by default. |
| `maxRuntime` | No | string | *(null)* | Partition specific maximum runtime limit, same formats as the cluster level `maxRuntime`. |
| `defaultRuntime` | No | string | *(null)* | Partition specific default runtime, same formats as the cluster level `defaultRuntime`. |

#### User

Each entry in `users` defines a cluster user.

| Field | Required | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `username` | Yes | string | - | Username of the user. Max 25 characters, lowercase letters/numbers only. |
| `sudo` | No | boolean | `false` | Whether the user has sudo access. At least one user in the cluster must have `sudo: true`. |

## Usage:

<!-- usage -->
```sh-session
$ npm install -g @acegoal07/taac
$ taac COMMAND
running command...
$ taac (--version)
@acegoal07/taac/1.1.8 darwin-arm64 node-v26.15.0
$ taac --help [COMMAND]
USAGE
  $ taac COMMAND
...
```
<!-- usagestop -->

## Commands:

<!-- commands -->
* [`taac autocomplete [SHELL]`](#taac-autocomplete-shell)
* [`taac cluster:compose FILE`](#taac-clustercompose-file)
* [`taac cluster:create`](#taac-clustercreate)
* [`taac cluster:duplicate TARGET DESTINATION`](#taac-clusterduplicate-target-destination)
* [`taac cluster:edit NAME`](#taac-clusteredit-name)
* [`taac cluster:exec NAME COMMAND`](#taac-clusterexec-name-command)
* [`taac cluster:export NAME`](#taac-clusterexport-name)
* [`taac cluster:recreate NAME`](#taac-clusterrecreate-name)
* [`taac cluster:restart NAME`](#taac-clusterrestart-name)
* [`taac cluster:start NAME`](#taac-clusterstart-name)
* [`taac cluster:stop NAME`](#taac-clusterstop-name)
* [`taac destroy NAME`](#taac-destroy-name)
* [`taac destroy:all`](#taac-destroyall)
* [`taac help [COMMAND]`](#taac-help-command)
* [`taac info NAME`](#taac-info-name)
* [`taac info:all`](#taac-infoall)
* [`taac node:drain CLUSTER NODE`](#taac-nodedrain-cluster-node)
* [`taac node:resume CLUSTER NODE`](#taac-noderesume-cluster-node)
* [`taac node:start CLUSTER NODE`](#taac-nodestart-cluster-node)
* [`taac node:stop CLUSTER NODE`](#taac-nodestop-cluster-node)
* [`taac ssh NAME`](#taac-ssh-name)
* [`taac ssh:forward NAME PORT`](#taac-sshforward-name-port)
* [`taac ssh:info NAME`](#taac-sshinfo-name)

## `taac autocomplete [SHELL]`

Display autocomplete installation instructions.

```
USAGE
  $ taac autocomplete [SHELL] [-r]

ARGUMENTS
  [SHELL]  (zsh|bash|powershell) Shell type

FLAGS
  -r, --refresh-cache  Refresh cache (ignores displaying instructions)

DESCRIPTION
  Display autocomplete installation instructions.

EXAMPLES
  $ taac autocomplete

  $ taac autocomplete bash

  $ taac autocomplete zsh

  $ taac autocomplete powershell

  $ taac autocomplete --refresh-cache
```

## `taac cluster:compose FILE`

Creates a cluster using the compose file provided

```
USAGE
  $ taac cluster:compose FILE [-a] [-D]

ARGUMENTS
  FILE  The file path

FLAGS
  -D, --dryrun     If the command should be run as a dry run
  -a, --autostart  whether to autostart the cluster

DESCRIPTION
  Creates a cluster using the compose file provided
```

## `taac cluster:create`

Creates a cluster using the flags provided

```
USAGE
  $ taac cluster:create [-a] [-b <value>...] [-c <value>] [-d] [-m <value>] [-l em|lmod] [-n <value>] [-k <value>]
    [-e <value>...] [-p <value>]

FLAGS
  -a, --autostart            whether to autostart the cluster
  -b, --commands=<value>...  [default: ] Additional commands to run during the creation of the cluster
  -c, --cpus=<value>         [default: 1] How many CPUs to give each node
  -d, --[no-]database        Whether or not a database should be setup for the cluster
  -e, --packages=<value>...  [default: ] A command separated list of packages to install when setting up the cluster
  -k, --nodes=<value>        [default: 1] How many nodes to give to the cluster
  -l, --module=<option>      [default: lmod] The module loader type to use in the cluster
                             <options: em|lmod>
  -m, --memory=<value>       [default: 1024] How much memory will be given to each node
  -n, --name=<value>         [default: taac] The name of the cluster
  -p, --port=<value>         [default: 2200] Which port to use for the SSH

DESCRIPTION
  Creates a cluster using the flags provided
```

## `taac cluster:duplicate TARGET DESTINATION`

Duplicates a cluster you've already made

```
USAGE
  $ taac cluster:duplicate TARGET DESTINATION

ARGUMENTS
  TARGET       The name of the cluster to duplicate
  DESTINATION  The name of the duplicate cluster

DESCRIPTION
  Duplicates a cluster you've already made
```

## `taac cluster:edit NAME`

Edits a taac cluster

```
USAGE
  $ taac cluster:edit NAME [-b <value>...] [-d] [-l em|lmod] [-e <value>...] [-p <value>]

ARGUMENTS
  NAME  The name of the cluster

FLAGS
  -b, --commands=<value>...  Additional commands to run during the creation of the cluster
  -d, --[no-]database        Whether or not a database should be setup for the cluster
  -e, --packages=<value>...  A command separated list of packages to install when setting up the cluster
  -l, --module=<option>      The module loader type to use in the cluster
                             <options: em|lmod>
  -p, --port=<value>         Which port to use for the SSH

DESCRIPTION
  Edits a taac cluster
```

## `taac cluster:exec NAME COMMAND`

Execute a command on the clusters login node

```
USAGE
  $ taac cluster:exec NAME COMMAND

ARGUMENTS
  NAME     The name of the cluster
  COMMAND  The command to execute

DESCRIPTION
  Execute a command on the clusters login node
```

## `taac cluster:export NAME`

Exports the cluster information file to the current working directory

```
USAGE
  $ taac cluster:export NAME [-f] [-F yaml|json] [-o <value>]

ARGUMENTS
  NAME  The name of the cluster

FLAGS
  -F, --format=<option>     [default: json] How the data should be formatted
                            <options: yaml|json>
  -f, --force               If the command should be forced
  -o, --outputFile=<value>  The output file

DESCRIPTION
  Exports the cluster information file to the current working directory
```

## `taac cluster:recreate NAME`

Completely recreates the files for the cluster

```
USAGE
  $ taac cluster:recreate NAME [-a]

ARGUMENTS
  NAME  The name of the cluster

FLAGS
  -a, --autostart  whether to autostart the cluster

DESCRIPTION
  Completely recreates the files for the cluster
```

## `taac cluster:restart NAME`

Restarts a running taac cluster

```
USAGE
  $ taac cluster:restart NAME

ARGUMENTS
  NAME  The name of the cluster

DESCRIPTION
  Restarts a running taac cluster
```

## `taac cluster:start NAME`

Starts a stopped taac cluster

```
USAGE
  $ taac cluster:start NAME

ARGUMENTS
  NAME  The name of the cluster

DESCRIPTION
  Starts a stopped taac cluster
```

## `taac cluster:stop NAME`

Stops a running taac cluster

```
USAGE
  $ taac cluster:stop NAME

ARGUMENTS
  NAME  The name of the cluster

DESCRIPTION
  Stops a running taac cluster
```

## `taac destroy NAME`

Destroys a specific taac cluster

```
USAGE
  $ taac destroy NAME [-x]

ARGUMENTS
  NAME  The name of the cluster

FLAGS
  -x, --preserve  Preserve cluster files so it can be booted again

DESCRIPTION
  Destroys a specific taac cluster
```

## `taac destroy:all`

Destroys all the docker clusters that have been created using the tool

```
USAGE
  $ taac destroy:all [-x]

FLAGS
  -x, --preserve  Preserve cluster files so it can be booted again

DESCRIPTION
  Destroys all the docker clusters that have been created using the tool
```

## `taac help [COMMAND]`

Display help for taac.

```
USAGE
  $ taac help [COMMAND...] [-n]

ARGUMENTS
  [COMMAND...]  Command to show help for.

FLAGS
  -n, --nested-commands  Include all nested commands in the output.

DESCRIPTION
  Display help for taac.
```

## `taac info NAME`

Gets info about a taac cluster

```
USAGE
  $ taac info NAME [-F table|json|list]

ARGUMENTS
  NAME  The name of the cluster

FLAGS
  -F, --format=<option>  [default: table] How the data should be formatted
                         <options: table|json|list>

DESCRIPTION
  Gets info about a taac cluster
```

## `taac info:all`

Lists all taac clusters that have been created

```
USAGE
  $ taac info:all [-F table|list|json] [-s up|down]

FLAGS
  -F, --format=<option>  [default: table] How the data should be formatted
                         <options: table|list|json>
  -s, --state=<option>   The state of the cluster
                         <options: up|down>

DESCRIPTION
  Lists all taac clusters that have been created
```

## `taac node:drain CLUSTER NODE`

Drains a node of a cluster

```
USAGE
  $ taac node:drain CLUSTER NODE

ARGUMENTS
  CLUSTER  The name of the cluster
  NODE     The name of the node

DESCRIPTION
  Drains a node of a cluster
```

## `taac node:resume CLUSTER NODE`

Resumes a drained node

```
USAGE
  $ taac node:resume CLUSTER NODE

ARGUMENTS
  CLUSTER  The name of the cluster
  NODE     The name of the node

DESCRIPTION
  Resumes a drained node
```

## `taac node:start CLUSTER NODE`

Starts a stopped node

```
USAGE
  $ taac node:start CLUSTER NODE

ARGUMENTS
  CLUSTER  The name of the cluster
  NODE     The name of the node

DESCRIPTION
  Starts a stopped node
```

## `taac node:stop CLUSTER NODE`

Stops a node

```
USAGE
  $ taac node:stop CLUSTER NODE

ARGUMENTS
  CLUSTER  The name of the cluster
  NODE     The name of the node

DESCRIPTION
  Stops a node
```

## `taac ssh NAME`

SSH into a running taac clusters

```
USAGE
  $ taac ssh NAME [-u <value>]

ARGUMENTS
  NAME  The name of the cluster

FLAGS
  -u, --user=<value>  The username of the user to use

DESCRIPTION
  SSH into a running taac clusters
```

## `taac ssh:forward NAME PORT`

Port forward out of the cluster to the current device

```
USAGE
  $ taac ssh:forward NAME PORT [-p <value>] [-u <value>]

ARGUMENTS
  NAME  The name of the cluster
  PORT  The port number forwarded from the cluster

FLAGS
  -p, --port=<value>  The destination port for the forwarding
  -u, --user=<value>  The username of the user to use

DESCRIPTION
  Port forward out of the cluster to the current device
```

## `taac ssh:info NAME`

Get taac cluster SSH information

```
USAGE
  $ taac ssh:info NAME [-u <value>]

ARGUMENTS
  NAME  The name of the cluster

FLAGS
  -u, --user=<value>  The username of the user to use

DESCRIPTION
  Get taac cluster SSH information
```
<!-- commandsstop -->
