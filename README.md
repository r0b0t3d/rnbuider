# rnbuilder

React Native builder tool

[![oclif](https://img.shields.io/badge/cli-oclif-brightgreen.svg)](https://oclif.io)
[![Version](https://img.shields.io/npm/v/rnbuilder.svg)](https://npmjs.org/package/rnbuilder)
[![CircleCI](https://circleci.com/gh/r0b0t3d/rnbuilder/tree/master.svg?style=shield)](https://circleci.com/gh/r0b0t3d/rnbuilder/tree/master)
[![Downloads/week](https://img.shields.io/npm/dw/rnbuilder.svg)](https://npmjs.org/package/rnbuilder)
[![License](https://img.shields.io/npm/l/rnbuilder.svg)](https://github.com/r0b0t3d/rnbuilder/blob/master/package.json)

<!-- toc -->
* [rnbuilder](#rnbuilder)
* [Setup](#setup)
* [Store uploads](#store-uploads)
* [Usage](#usage)
* [Commands](#commands)
<!-- tocstop -->

# Setup

## Google Play Store (Android)

Builds are uploaded to Google Play using **GCP service account impersonation** — no private key files stored on disk.

Run once per machine:

```sh-session
$ rnbuilder setup-gcp
```

Each client `.env` must set `GOOGLE_APPLICATION_CREDENTIALS` pointing to the SA's ADC file.
Google Play Console limits one service account to 10 developer accounts — use multiple SAs for more clients.

See [docs/gcp-service-account-impersonation.md](docs/gcp-service-account-impersonation.md) for full setup, adding new service accounts, client mapping, and troubleshooting.

# Store uploads

With `--distribute store`, rnbuilder builds each client, then uploads the IPA or AAB in the background. The next build starts while the previous upload runs. A failed upload retries 3 times. After 3 failures, rnbuilder keeps the file and prints a `retry with:` command.

## Watch uploads in tmux

Upload output goes to `fastlane/logs/upload.log` in the project where you run rnbuilder. The main console shows only short status lines. rnbuilder clears the log at the start of each store run.

1. Start the build in one tmux window.
2. Create a second window: `Ctrl-b c`.
3. In the second window, go to the project folder and run:

   ```sh-session
   $ tail -f fastlane/logs/upload.log
   ```

4. Switch between the windows: `Ctrl-b n` (next) and `Ctrl-b p` (previous).

Inside tmux, rnbuilder also shows the upload state in the status bar, for example `uploads: 1 running, 1/3 done, 0 failed`. When the run ends, rnbuilder restores your own `status-right`. If you stop rnbuilder with `Ctrl-C`, the status stays set. Reset it with:

```sh-session
$ tmux set-option -u status-right
```

# Usage

<!-- usage -->
```sh-session
$ npm install -g rnbuilder
$ rnbuilder COMMAND
running command...
$ rnbuilder (--version)
rnbuilder/0.6.92 darwin-arm64 node-v24.13.0
$ rnbuilder --help [COMMAND]
USAGE
  $ rnbuilder COMMAND
...
```
<!-- usagestop -->

# Commands

<!-- commands -->
* [`rnbuilder build`](#rnbuilder-build)
* [`rnbuilder check-version`](#rnbuilder-check-version)
* [`rnbuilder codepush`](#rnbuilder-codepush)
* [`rnbuilder google-key`](#rnbuilder-google-key)
* [`rnbuilder help [COMMAND]`](#rnbuilder-help-command)
* [`rnbuilder initialize`](#rnbuilder-initialize)
* [`rnbuilder match-check`](#rnbuilder-match-check)
* [`rnbuilder match-nuke`](#rnbuilder-match-nuke)
* [`rnbuilder reject-review`](#rnbuilder-reject-review)
* [`rnbuilder setup`](#rnbuilder-setup)
* [`rnbuilder setup-gcp`](#rnbuilder-setup-gcp)
* [`rnbuilder submit-review`](#rnbuilder-submit-review)
* [`rnbuilder sync-udids`](#rnbuilder-sync-udids)
* [`rnbuilder upload`](#rnbuilder-upload)

## `rnbuilder build`

Build react native apps

```
USAGE
  $ rnbuilder build [-h] [-c <value>] [-t android|ios|android,ios] [-e <value>] [-b <value>] [-v <value>]
    [-i <value>] [-d <value>] [-f] [-t <value>] [-u <value>] [-g] [-s] [--groupsIos <value>] [--groupsAndroid <value>]
    [--skipCheckVersion] [-n]

FLAGS
  -b, --branch=<value>          Set the source branch used to build the app
  -c, --client=<value>          Set client that you want to build app
  -d, --distribute=<value>      Specify where to distribute app
  -e, --env=<value>             Set the environment: prod, staging, dev
  -f, --firebase                If enabled, the build will be uploaded to firebase
  -g, --gitReset                Do git reset when building
  -h, --help                    Show CLI help.
  -i, --installr=<value>        If enabled, the build will be uploaded to installR
  -n, --install                 Install dependencies before building
  -s, --cleanup                 Do cleanup when building
  -t, --target=<option>         Set the build target: android, ios or both
                                <options: android|ios|android,ios>
  -t, --testersIos=<value>      Tester ids for iOS distribution
  -u, --testersAndroid=<value>  Tester ids for Android distribution
  -v, --version=<value>         Set the version number for this build
      --groupsAndroid=<value>   Groups ids for Android distribution
      --groupsIos=<value>       Groups ids for iOS distribution
      --skipCheckVersion        Skip checking current version on stores

DESCRIPTION
  Build react native apps

EXAMPLES
  $ rnbuilder build
  hello world from ./src/build.ts!
```

_See code: [src/commands/build.ts](https://github.com/r0b0t3d/rnbuilder/blob/v0.6.92/src/commands/build.ts)_

## `rnbuilder check-version`

Check live versions

```
USAGE
  $ rnbuilder check-version [-h] [-c <value>]

FLAGS
  -c, --client=<value>  Select client that you want to sync udids
  -h, --help            Show CLI help.

DESCRIPTION
  Check live versions

EXAMPLES
  $ rnbuilder check-version
      Nuke certificates ./src/match-check.ts!
```

_See code: [src/commands/check-version.ts](https://github.com/r0b0t3d/rnbuilder/blob/v0.6.92/src/commands/check-version.ts)_

## `rnbuilder codepush`

Push changes to existing apps

```
USAGE
  $ rnbuilder codepush [-h] [-c <value>]

FLAGS
  -c, --client=<value>  Select client that you want to push update
  -h, --help            Show CLI help.

DESCRIPTION
  Push changes to existing apps

EXAMPLES
  $ rnbuilder codepush
      Push changes to existing apps ./src/firebase-sync-udids.ts!
```

_See code: [src/commands/codepush.ts](https://github.com/r0b0t3d/rnbuilder/blob/v0.6.92/src/commands/codepush.ts)_

## `rnbuilder google-key`

Nuke certificates

```
USAGE
  $ rnbuilder google-key [-h] [-c <value>]

FLAGS
  -c, --client=<value>  Select client that you want to sync udids
  -h, --help            Show CLI help.

DESCRIPTION
  Nuke certificates

EXAMPLES
  $ rnbuilder match-check
      Nuke certificates ./src/match-check.ts!
```

_See code: [src/commands/google-key.ts](https://github.com/r0b0t3d/rnbuilder/blob/v0.6.92/src/commands/google-key.ts)_

## `rnbuilder help [COMMAND]`

Display help for rnbuilder.

```
USAGE
  $ rnbuilder help [COMMAND...] [-n]

ARGUMENTS
  [COMMAND...]  Command to show help for.

FLAGS
  -n, --nested-commands  Include all nested commands in the output.

DESCRIPTION
  Display help for rnbuilder.
```

_See code: [@oclif/plugin-help](https://github.com/oclif/plugin-help/blob/7.0.13/src/commands/help.ts)_

## `rnbuilder initialize`

Initialize the environment for first run

```
USAGE
  $ rnbuilder initialize

DESCRIPTION
  Initialize the environment for first run

EXAMPLES
  $ rnbuilder initialize
  initialize environment for first run from ./src/initialize.ts!
```

_See code: [src/commands/initialize.ts](https://github.com/r0b0t3d/rnbuilder/blob/v0.6.92/src/commands/initialize.ts)_

## `rnbuilder match-check`

Check match certificates

```
USAGE
  $ rnbuilder match-check [-h] [-c <value>]

FLAGS
  -c, --client=<value>  Select client that you want to check match certificates
  -h, --help            Show CLI help.

DESCRIPTION
  Check match certificates

EXAMPLES
  $ rnbuilder match-check
      Check match certificates ./src/match-check.ts!
```

_See code: [src/commands/match-check.ts](https://github.com/r0b0t3d/rnbuilder/blob/v0.6.92/src/commands/match-check.ts)_

## `rnbuilder match-nuke`

Nuke certificates

```
USAGE
  $ rnbuilder match-nuke [-h] [-c <value>]

FLAGS
  -c, --client=<value>  Select client that you want to sync udids
  -h, --help            Show CLI help.

DESCRIPTION
  Nuke certificates

EXAMPLES
  $ rnbuilder match-nuke
      Nuke certificates ./src/match-nuke.ts!
```

_See code: [src/commands/match-nuke.ts](https://github.com/r0b0t3d/rnbuilder/blob/v0.6.92/src/commands/match-nuke.ts)_

## `rnbuilder reject-review`

Reject current App Store review version (In Review or Pending Developer Release)

```
USAGE
  $ rnbuilder reject-review [-h] [-c <value>]

FLAGS
  -c, --client=<value>  Select client to reject App Store review version
  -h, --help            Show CLI help.

DESCRIPTION
  Reject current App Store review version (In Review or Pending Developer Release)

EXAMPLES
  $ rnbuilder reject-review
```

_See code: [src/commands/reject-review.ts](https://github.com/r0b0t3d/rnbuilder/blob/v0.6.92/src/commands/reject-review.ts)_

## `rnbuilder setup`

Setup new client

```
USAGE
  $ rnbuilder setup [-h]

FLAGS
  -h, --help  Show CLI help.

DESCRIPTION
  Setup new client

EXAMPLES
  $ rnbuilder build
  hello world from ./src/setup.ts!
```

_See code: [src/commands/setup.ts](https://github.com/r0b0t3d/rnbuilder/blob/v0.6.92/src/commands/setup.ts)_

## `rnbuilder setup-gcp`

Setup GCP service account impersonation

```
USAGE
  $ rnbuilder setup-gcp [-h]

FLAGS
  -h, --help  Show CLI help.

DESCRIPTION
  Setup GCP service account impersonation
```

_See code: [src/commands/setup-gcp.ts](https://github.com/r0b0t3d/rnbuilder/blob/v0.6.92/src/commands/setup-gcp.ts)_

## `rnbuilder submit-review`

Submit ios for review

```
USAGE
  $ rnbuilder submit-review [-h] [-c <value>]

FLAGS
  -c, --client=<value>  Select client that you want to push update
  -h, --help            Show CLI help.

DESCRIPTION
  Submit ios for review

EXAMPLES
  $ rnbuilder submit-review
      Push changes to existing apps ./src/firebase-sync-udids.ts!
```

_See code: [src/commands/submit-review.ts](https://github.com/r0b0t3d/rnbuilder/blob/v0.6.92/src/commands/submit-review.ts)_

## `rnbuilder sync-udids`

Sync device UDIDs from firebase

```
USAGE
  $ rnbuilder sync-udids [-h] [-c <value>]

FLAGS
  -c, --client=<value>  Select client that you want to sync udids
  -h, --help            Show CLI help.

DESCRIPTION
  Sync device UDIDs from firebase

EXAMPLES
  $ rnbuilder sync-udids
      Sync device UDIDs from firebase from ./src/firebase-sync-udids.ts!
```

_See code: [src/commands/sync-udids.ts](https://github.com/r0b0t3d/rnbuilder/blob/v0.6.92/src/commands/sync-udids.ts)_

## `rnbuilder upload`

Upload a kept IPA or AAB to the store for one client (use after a failed upload)

```
USAGE
  $ rnbuilder upload -c <value> [-h] [-t ios|android] [-e <value>] [-f <value>]

FLAGS
  -c, --client=<value>   (required) Client to upload for
  -e, --env=<value>      [default: prod] Environment: prod, staging, dev
  -f, --file=<value>     IPA or AAB to upload. Default: newest kept file for the client
  -h, --help             Show CLI help.
  -t, --target=<option>  [default: ios] Platform to upload
                         <options: ios|android>

DESCRIPTION
  Upload a kept IPA or AAB to the store for one client (use after a failed upload)

EXAMPLES
  $ rnbuilder upload --client nehamsob

  $ rnbuilder upload --client nehamsob --target android --env prod

  $ rnbuilder upload --client nehamsob --file /path/to/app.ipa
```

_See code: [src/commands/upload.ts](https://github.com/r0b0t3d/rnbuilder/blob/v0.6.92/src/commands/upload.ts)_
<!-- commandsstop -->
