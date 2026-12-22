# Quickstart

A brief guide to the features of taac.

## Installation

Ensure you have `Node.js 24 or higher` as well as Docker with Docker Compose.
Make sure the Docker service is running as well.

run:

```sh
npm i -g @acegoal07/taac
```

Check to see if it installed:

```sh
taac --version
```

### Autocomplete

To enable tab completion on the commands, run:

```sh
taac autocomplete
```

and follow the instructions shown.

## Creating a basic cluster

To create a basic cluster, run:

```sh
taac cluster:create -n my-cluster
```

This will create a minimal cluster with the default values:

- Module framework: lmod
- Accounting Database: No
- 1 Node
   - 1 CPU core and 1024 MB of memory
- 1 partition

You can see a more in-depth overview of this cluster by running:

```sh
taac info my-cluster
```

## Launching your cluster

To launch your cluster, run:

```sh
taac cluster:start my-cluster
```

Be aware that launching your first cluster may take a few minutes while Slurm is built.

Once your cluster has launched, you can connect to it by running:

```sh
taac ssh my-cluster
```

This will take you to the login node, where you will have an account with Slurm set up for you, with `sinfo`, `squeue`, and `srun` all being available to run.

If you would like to see the files that are being used to run the cluster, look at the `info` command and go to the path it shows.

## Stopping and Destroying

Once you're done with your cluster you can stop it with:

```sh
taac cluster:stop my-cluster
```

If you want to fully get rid of it, you can use

```sh
taac destroy my-cluster
```

This will get rid of all of the setup files.

## Creating a more complex cluster

If you want a cluster with more complex partition layouts, custom node names, and different configurations, you can use the `cluster:compose` feature.
Create a `complex-cluster.yaml` file with the following:

```yaml
name: the-cooler-cluster
nodes:
   - prefix: node
     count: 2
     cpus: 1
     memory: 1024
   - prefix: gpu
     count: 1
     cpus: 1
     memory: 1024
partitions:
   - name: compute
     default: true
     nodes:
        - node01
        - node02
   - name: gpu
     nodes:
        - gpu01
database: true
commands: []
packages: []
module: lmod
port: 2200
```

and run:

```sh
taac cluster:compose ./complex-cluster.yaml
```

This will create a 3 node cluster, with 2 normal compute nodes and one GPU node.
(Note: This isn't a real GPU node, it's just pretending)
It will also have an accounting database that will let you use `sacct`.

Be careful when running this cluster, as it involves a fair number of Docker containers and can eat up memory.
Make sure you have the resources needed before running it.

## Exporting a Cluster

Once you've made a cluster you're really happy with, you can export it back to a `.yaml` compose file with

```sh
taac cluster:export my-cluster
```

## Port Forwarding

If you have a service running on your cluster and you want to be able to access it from outside the Docker environment, you'll have to tunnel the connection through ssh.
To demonstrate this, log into your cluster and run:

```sh
echo '<h1>Your web server is running successfully.</h1><p>HTTP 200 OK</p>' > index.html && python3 -m http.server 8000
```

This will run a lightweight webserver on your cluster.
Open a new terminal and run:

```sh
taac ssh:forward my-cluster 8000
```

You should now be able to go to a web browser on your local machine and access http://localhost:8000
