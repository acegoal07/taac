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

## Available commands:

- `taac help`: Display help information
- `taac cluster:create`: Create a new cluster
   - `--autostart`: Automatically start the cluster after creation
   - `--name=<cluster_name>`: Specify the name of the cluster
   - `--nodes=<number_of_nodes>`: Specify the number of nodes in the cluster
   - `--cpus=<cpu_limit>`: Specify the CPU limit for each node
   - `--memory=<memory_limit>`: Specify the memory limit for each node
   - `--port=<port_number>`: Specify the port number for the cluster
   - `--database`: whether to include a database in the cluster
   - `--module=<module_name>`: which module manager to use (default is `Lmod`) available options are `lmod` and `em`
   - `--packages=<packages_name>`: Specify any extra packages to be installed in the cluster (comma-separated list)
   - `--commands=<command>`: Specify any extra commands to be executed in the cluster (comma-separated list) (run before packages installation)
- `taac cluster:duplicate <target_cluster_name> <new_cluster_name>`: Duplicate an existing cluster with a new name
- `taac cluster:edit <cluster_name>`: Edit the configuration of a specific cluster
   - `--port=<port_number>`: Specify the port number for the cluster
   - `--database`: whether to include a database in the cluster
   - `--module=<module_name>`: which module manager to use (default is `Lmod`) available options are `lmod` and `em`§
   - `--packages=<packages_name>`: Specify any extra packages to be installed in the cluster (comma-separated list)(Environment Modules)
   - `--commands=<command>`: Specify any extra commands to be executed in the cluster (comma-separated list) (run before packages installation)
- `taac cluster:exec <cluster_name> <command>`: Execute a command in a specific cluster
- `taac cluster:export <cluster_name>`: Export the compose file of a specific cluster to the current directory
   - `--format=<format>`: Takes in either a `yaml` or `json` option on how to format the data
- `taac cluster:recreate <cluster_name>`: Recreate a specific cluster
   - `--autostart`: Automatically start the cluster after recreation
- `taac cluster:restart <cluster_name>`: Restart a specific cluster
- `taac cluster:start <cluster_name>`: Start a specific cluster
- `taac cluster:stop <cluster_name>`: Stop a specific cluster
- `taac cluster:compose <path_to_compose>`: Create a cluster using a compose file
   - `--autostart`: Automatically start the cluster after creation
   - `--dryrun`: Checks whether the compose file is valid
- `taac destroy:all`: Destroy all clusters
   - `--preserve`: Preserve the clusters file so it can be used to recreate the clusters later§
- `taac destroy <cluster_name>`: Destroy a specific cluster
   - `--preserve`: Preserve the clusters file so it can be used to recreate the clusters later
- `taac ssh <cluster_name>`: SSH into a specific cluster
   - `--user=<username>`: Specify the username to use for SSH connection (default is the first sudo user)
- `taac ssh:forward <cluster_name> <remote_port>`: Forward a local port to a remote port in a specific cluster
   - `--user=<username>`: Specify the username to use for SSH connection (default is the first sudo user)
- `taac ssh:info <cluster_name>`: Get SSH connection information for a specific cluster
   - `--user=<username>`: Specify the username to use for SSH connection (default is the first sudo user)
- `taac info <cluster_name>`: Get information about a specific cluster
   - `--format=<format>`: Takes in either a `table`, `list`, or `json` option on how to format the data
- `taac info:all`: List all available clusters
   - `--state=<state>`: Filter clusters by state (up or down) by default it will show all clusters
   - `--format=<format>`: Takes in either a `table`, `list`, or `json` option on how to format the data

## Cluster Compose:

For more complex cluster specifications, use `cluster:compose`. This takes in a YAML file, and creates a cluster from it.
The following is the structure of the compose file:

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
     default: false
     nodes:
        - node01
users:
   - username: dev
     sudo: true
   - username: user
     sudo: false
database: false
commands: []
packages: []
module: lmod
port: 2200
```
