/* eslint-disable complexity */
import { Command, Flags } from '@oclif/core';
import { spawn, spawnSync } from 'child_process';
import * as fs from 'fs';
import * as inquirer from 'inquirer';
import * as os from 'os';
import * as path from 'path';
import * as shell from 'shelljs';
import {
  buildKeyValuePairs,
  getDirectories,
  getFastlaneConfigs,
  getJsonFile,
  getTesterGroups,
} from '../utils/common';

inquirer.registerPrompt(
  'checkbox-plus',
  require('inquirer-checkbox-plus-prompt'),
);

const UPLOAD_ATTEMPTS = 3;
const UPLOAD_RETRY_DELAY_MS = 30_000;
const FASTLANE_STARTUP_WINDOW_MS = 20_000;

const sleep = (ms: number) =>
  new Promise<void>(resolve => {
    setTimeout(resolve, ms);
  });

const DEFERRED_UPLOADS: Record<
  string,
  { extension: string; buildOption: string; uploadOption: string; lane: string }
> = {
  ios: {
    extension: 'ipa',
    buildOption: 'ipaPath',
    uploadOption: 'ipa',
    lane: 'upload_ipa',
  },
  android: {
    extension: 'aab',
    buildOption: 'aabPath',
    uploadOption: 'aab',
    lane: 'upload_aab',
  },
};

export default class Build extends Command {
  static description = 'Build react native apps';

  static examples = [
    `$ rnbuilder build
hello world from ./src/build.ts!
`,
  ];

  static flags = {
    help: Flags.help({ char: 'h' }),
    client: Flags.string({
      char: 'c',
      description: 'Set client that you want to build app',
    }),
    target: Flags.string({
      char: 't',
      description: 'Set the build target: android, ios or both',
      options: ['android', 'ios', 'android,ios'],
    }),
    env: Flags.string({
      char: 'e',
      description: 'Set the environment: prod, staging, dev',
    }),
    branch: Flags.string({
      char: 'b',
      description: 'Set the source branch used to build the app',
    }),
    version: Flags.string({
      char: 'v',
      description: 'Set the version number for this build',
    }),
    installr: Flags.string({
      char: 'i',
      description: 'If enabled, the build will be uploaded to installR',
    }),
    distribute: Flags.string({
      char: 'd',
      description: 'Specify where to distribute app',
    }),
    firebase: Flags.boolean({
      char: 'f',
      description: 'If enabled, the build will be uploaded to firebase',
    }),
    testersIos: Flags.string({
      char: 't',
      description: 'Tester ids for iOS distribution',
    }),
    testersAndroid: Flags.string({
      char: 'u',
      description: 'Tester ids for Android distribution',
    }),
    gitReset: Flags.boolean({
      char: 'g',
      description: 'Do git reset when building',
    }),
    cleanup: Flags.boolean({
      char: 's',
      description: 'Do cleanup when building',
    }),
    groupsIos: Flags.string({
      description: 'Groups ids for iOS distribution',
    }),
    groupsAndroid: Flags.string({
      description: 'Groups ids for Android distribution',
    }),
    skipCheckVersion: Flags.boolean({
      description: 'Skip checking current version on stores',
    }),
    install: Flags.boolean({
      char: 'n',
      description: 'Install dependencies before building',
      default: false,
    }),
  };


  askForMissingFields = async (flags: any) => {
    let questions = [];
    let result = flags;
    if (!flags.client) {
      const clients = getDirectories('./fastlane/clients');
      if (clients.length > 0) {
        const appVersions = require(process.cwd() + '/app.json');
        questions.push({
          type: 'checkbox-plus',
          name: 'client',
          message: 'What is the client?',
          pageSize: 100,
          highlight: true,
          searchable: true,
          default: [],
          source: (answersSoFar: string, input: string) => {
            input = input || '';
            return new Promise(resolve => {
              const matches = clients
                .map(
                  client =>
                    `${client}${
                      appVersions[client]?.name
                        ? ` - ${appVersions[client]?.name}`
                        : ''
                    }`,
                )
                .filter(client =>
                  client.toLowerCase().includes(input.toLowerCase()),
                );
              resolve(matches);
            });
          },
          validate: (input: string[]) => {
            return new Promise(resolve => {
              if (input.length === 0) {
                resolve('You need to select at least 1 client');
              } else {
                resolve(true);
              }
            });
          },
        });
      }
    }
    if (!flags.target) {
      questions.push({
        type: 'checkbox',
        name: 'target',
        message: 'What is the build target?',
        default: ['android', 'ios'],
        choices: ['android', 'ios'],
      });
    } else {
      result.target = flags.target.split(',');
    }
    if (!flags.env) {
      questions.push({
        type: 'list',
        name: 'env',
        message: 'What is the environment?',
        choices: this.fastlaneConfigs.env ?? ['dev', 'staging', 'prod'],
        filter(val: string) {
          return val.toLowerCase();
        },
      });
    }
    if (!flags.branch) {
      questions.push({
        type: 'list',
        name: 'branch',
        message: 'What is the source branch?',
        default: '',
        choices: ['', ...(this.fastlaneConfigs.branches ?? ['dev', 'master'])],
        filter(val: string) {
          return val.toLowerCase();
        },
      });
    }
    if (questions.length > 0) {
      const answers = await inquirer.prompt(questions);
      result = {
        ...flags,
        ...answers,
      };
    }
    questions = [];
    if (result.env === 'prod' && !flags.distribute) {
      questions.push({
        type: 'list',
        name: 'distribute',
        message: 'What would you like to distribute to?',
        default: 'store',
        choices: ['store', 'firebase'],
        filter(val: string) {
          return val.toLowerCase();
        },
      });
      const answers = await inquirer.prompt(questions);
      result = {
        ...result,
        ...answers,
        firebase: answers.distribute === 'firebase',
      };
    }
    const postQuestions = [];
    if (result.env !== 'prod') {
      if (!flags.firebase) {
        postQuestions.push({
          type: 'confirm',
          name: 'firebase',
          message: 'Would you like to upload to firebase?',
          default: true,
        });
      }
      if (process.env.INSTALLR_TOKEN) {
        postQuestions.push({
          type: 'confirm',
          name: 'installr',
          message: 'Would you like to upload to installr?',
          default: true,
        });
      }
    } else if (result.distribute === 'store' && !flags.version) {
      postQuestions.push({
        type: 'list',
        name: 'version',
        message: 'What is the version bump?',
        choices: ['patch', 'minor', 'major'],
        validate: (input: string) => {
          if (!input) {
            return 'You need to specify the version';
          }
          return true;
        },
      });
    }
    if (postQuestions.length > 0) {
      const answers = await inquirer.prompt(postQuestions);
      result = {
        ...result,
        ...answers,
        distribute: answers.firebase ? 'firebase' : result.distribute,
      };
    }
    if (
      result.installr ||
      (result.distribute !== 'store' &&
        result.firebase &&
        !flags.groupsIos &&
        !flags.groupsAndroid)
    ) {
      const testersAnswer = await inquirer.prompt([
        {
          type: 'expand',
          name: 'testers',
          message: 'Add testers to download the app?',
          choices: [
            {
              key: 'g',
              name: 'Test groups',
              value: 'groups',
            },
            {
              key: 't',
              name: 'Tester emails',
              value: 'testers',
            },
            {
              key: 'n',
              name: 'No',
              value: 'no-tester',
            },
          ],
          default: 'no-tester',
        },
      ]);
      if (testersAnswer.testers) {
        if (testersAnswer.testers !== 'no-tester') {
          const androidBuild = result.target.includes('android');
          const iosBuild = result.target.includes('ios');
          const bothPlatforms = androidBuild && iosBuild;
          const name = `${testersAnswer.testers}${
            androidBuild ? 'Android' : 'Ios'
          }`;
          const answers = await inquirer.prompt([
            {
              type: 'input',
              name,
              message:
                'Please enter tester ' +
                (testersAnswer.testers === 'groups' ? 'group(s)' : 'email(s)'),
              suffix: ` for ${
                androidBuild ? 'Android' : 'iOS'
              } (separated by commas)`,
              default:
                testersAnswer.testers === 'groups'
                  ? getTesterGroups(this.fastlaneConfigs, result.env)
                  : '',
            },
          ]);
          result = {
            ...result,
            ...answers,
          };
          if (bothPlatforms) {
            const anotherAnswer = await inquirer.prompt([
              {
                type: 'input',
                name: `${testersAnswer.testers}Ios`,
                message:
                  'Please enter tester ' +
                  (testersAnswer.testers === 'groups'
                    ? 'group(s)'
                    : 'email(s)'),
                suffix: ' for iOS (separated by commas)',
                default:
                  testersAnswer.testers === 'groups'
                    ? (answers.groupsAndroid ??
                      getTesterGroups(this.fastlaneConfigs, result.env))
                    : answers.testersAndroid,
              },
            ]);
            result = {
              ...result,
              ...anotherAnswer,
            };
          }
        }
      }
    }
    return result;
  };

  async runPlatforms(
    target: string[],
    parameters: any,
    otherParams: any,
    client?: string,
  ): Promise<Promise<number>[]> {
    const uploads: Promise<number>[] = [];
    const cwd = process.cwd();
    for (const t of target) {
      const deferred =
        otherParams.distribute === 'store' ? DEFERRED_UPLOADS[t] : undefined;
      const artifactPath = deferred
        ? path.join(
            os.tmpdir(),
            `rnbuilder-${client || 'app'}-${t}-${Date.now()}.${
              deferred.extension
            }`,
          )
        : undefined;
      const buildParameters = deferred
        ? [...parameters, `${deferred.buildOption}:"${artifactPath}"`]
        : parameters;
      const cmd = `bundle exec fastlane ${t} build ${buildParameters.join(
        ' ',
      )} --env ${otherParams.env}`;
      console.log({ cmd });
      this.currentBuild = `${client || 'app'} ${t}`;
      this.updateStatus();
      const buildCode = await this.runBuild(cmd, cwd, this.currentBuild);
      this.currentBuild = '';
      this.buildDone++;
      this.updateStatus();
      if (
        deferred &&
        artifactPath &&
        buildCode === 0 &&
        fs.existsSync(artifactPath)
      ) {
        const uploadParameters = [
          ...parameters,
          `${deferred.uploadOption}:"${artifactPath}"`,
        ];
        uploads.push(
          this.upload(
            t,
            deferred.lane,
            uploadParameters,
            otherParams.env,
            artifactPath,
            cwd,
            client,
          ),
        );
      }
    }

    return uploads;
  }

  async upload(
    platform: string,
    lane: string,
    parameters: string[],
    env: string,
    artifactPath: string,
    cwd: string,
    client?: string,
  ): Promise<number> {
    this.uploadStarted++;
    this.updateStatus();
    const label = `[upload ${this.uploadStarted}/${this.uploadTotal} ${
      client || 'app'
    } ${platform}] `;
    const command = `bundle exec fastlane ${platform} ${lane} ${parameters.join(
      ' ',
    )} --env ${env}`;
    let code = 1;
    for (let attempt = 1; attempt <= UPLOAD_ATTEMPTS; attempt++) {
      code = await this.runUpload(
        command,
        label,
        cwd,
        attempt === UPLOAD_ATTEMPTS,
      );
      if (code === 0) {
        fs.rmSync(artifactPath, { force: true });
        this.logUploadFinished(label, 'uploaded');
        return 0;
      }

      console.log(`${label}attempt ${attempt}/${UPLOAD_ATTEMPTS} failed`);
      if (attempt < UPLOAD_ATTEMPTS) {
        await sleep(UPLOAD_RETRY_DELAY_MS);
      }
    }

    console.log(`${label}upload failed. File kept at ${artifactPath}`);
    console.log(`${label}retry with: ${command}`);
    this.logUploadFinished(label, 'failed');
    return code;
  }

  async acquireStartup(): Promise<() => void> {
    const previous = this.startupGate;
    let release!: () => void;
    this.startupGate = new Promise<void>(resolve => {
      release = resolve;
    });
    await previous;
    return () => {
      setTimeout(release, FASTLANE_STARTUP_WINDOW_MS);
    };
  }

  async runBuild(
    command: string,
    cwd: string,
    logPrefix: string,
  ): Promise<number> {
    const releaseStartup = await this.acquireStartup();
    const child = spawn(command, {
      cwd,
      shell: true,
      stdio: 'inherit',
      env: { ...process.env, RNBUILDER_LOG_PREFIX: logPrefix },
    });
    releaseStartup();
    return new Promise(resolve => {
      child.on('exit', code => {
        resolve(code ?? 1);
      });
    });
  }

  logUploadFinished(label: string, result: string) {
    this.uploadFinished++;
    if (result === 'failed') {
      this.uploadFailed++;
    }

    this.updateStatus();
    console.log(
      `${label}${result} (${this.uploadFinished}/${this.uploadTotal} finished)`,
    );
  }

  updateStatus() {
    if (!process.env.TMUX) {
      return;
    }

    const parts: string[] = [];
    if (this.currentBuild) {
      parts.push(
        `building ${this.buildDone + 1}/${this.buildTotal} ${this.currentBuild}`,
      );
    } else if (this.buildTotal) {
      parts.push(`builds ${this.buildDone}/${this.buildTotal} done`);
    }

    if (this.uploadTotal) {
      const running = this.uploadStarted - this.uploadFinished;
      parts.push(
        `uploads: ${running} running, ${this.uploadFinished}/${this.uploadTotal} done, ${this.uploadFailed} failed`,
      );
    }

    const text = `${parts.join(' | ')} `;
    spawnSync('tmux', ['set-option', 'status-right-length', '100']);
    spawnSync('tmux', ['set-option', 'status-right', text]);
  }

  clearStatus() {
    if (process.env.TMUX) {
      spawnSync('tmux', ['set-option', '-u', 'status-right']);
      spawnSync('tmux', ['set-option', '-u', 'status-right-length']);
    }
  }

  async runUpload(
    command: string,
    label: string,
    cwd: string,
    finalAttempt: boolean,
  ): Promise<number> {
    const releaseStartup = await this.acquireStartup();
    const child = shell.exec(command, {
      async: true,
      cwd,
      silent: true,
      env: {
        ...process.env,
        UPLOAD_FINAL_ATTEMPT: String(finalAttempt),
      },
    }) as any;
    const print = (data: string) => {
      data
        .split('\n')
        .filter(line => line.trim())
        .forEach(line => {
          fs.appendFileSync(this.uploadLog, `${label}${line}\n`);
        });
    };

    child.stdout.on('data', print);
    child.stderr.on('data', print);
    releaseStartup();
    return new Promise(resolve => {
      child.on('exit', (code: number) => {
        resolve(code);
      });
    });
  }

  fastlaneConfigs: any;

  startupGate: Promise<void> = Promise.resolve();

  buildTotal = 0;

  buildDone = 0;

  currentBuild = '';

  uploadTotal = 0;

  uploadStarted = 0;

  uploadFinished = 0;

  uploadFailed = 0;

  uploadLog = '';

  async run() {
    this.fastlaneConfigs = getFastlaneConfigs();
    const { flags } = await this.parse(Build);
    const params = await this.askForMissingFields(flags);
    const { client, target: originalTarget, ...otherParams } = params;
    let target = originalTarget;
    if (typeof target === 'string') {
      if (target === 'both') {
        target = ['ios', 'android'];
      } else {
        target = [target];
      }
    }
    const jsonFile = getJsonFile(otherParams.env);
    const parameters: any = buildKeyValuePairs({
      ...otherParams,
      json_file: jsonFile,
    });

    if (flags.gitReset) {
      if (params.branch) {
        shell.exec(`git reset --hard && git checkout ${params.branch}`);
      }
    }
    shell.exec('git pull');
    if (flags.cleanup) {
      // Clean fastlane builds
      shell.exec('rm -rf fastlane/builds');
      shell.exec('rm ios/.xcode.env.local');
      shell.exec(
        'rm -rf android/.gradle android/build android/app/build android/app/.cxx node_modules',
      );
    }
    if (flags.install) {
      shell.exec('bundle update --bundler');
      shell.exec('bundle install');
      const installCmd =
        shell.test('-f', 'bun.lockb') || shell.test('-f', 'bun.lock')
          ? 'bun install'
          : shell.test('-f', 'pnpm-lock.yaml')
            ? 'pnpm install'
            : 'yarn install';
      shell.exec(installCmd);
      shell.exec('cd android && ./gradlew generateCodegenArtifactsFromSchema');
    }

    this.buildTotal = (client ? client.length : 1) * target.length;
    this.updateStatus();
    if (otherParams.distribute === 'store') {
      this.uploadTotal = (client ? client.length : 1) * target.length;
      this.uploadLog = path.join(process.cwd(), 'fastlane/logs/upload.log');
      fs.mkdirSync(path.dirname(this.uploadLog), { recursive: true });
      fs.writeFileSync(this.uploadLog, '');
      console.log(`Upload log: tail -f ${this.uploadLog}`);
      this.updateStatus();
    }

    const uploads: Promise<number>[] = [];
    if (client) {
      for (const cl of client) {
        const c = cl.split(' ')[0];
        shell.cd(`fastlane/clients/${c}`);
        shell.exec('pwd');
        uploads.push(
          ...(await this.runPlatforms(
            target,
            [...parameters, `client:${c}`],
            otherParams,
            c,
          )),
        );
        shell.cd('../../..');
        shell.exec('pwd');
      }
    } else {
      shell.cd('fastlane');
      uploads.push(
        ...(await this.runPlatforms(target, parameters, otherParams)),
      );
      shell.cd('..');
      shell.exec('pwd');
    }

    const codes = await Promise.all(uploads);
    this.clearStatus();
    if (codes.some(code => code !== 0)) {
      this.error('One or more uploads failed', { exit: 1 });
    }
  }
}
