import { Command, Flags } from '@oclif/core';
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { buildKeyValuePairs, getJsonFile } from '../utils/common';
import { DEFERRED_UPLOADS } from '../utils/uploads';

export default class Upload extends Command {
  static description =
    'Upload a kept IPA or AAB to the store for one client (use after a failed upload)';

  static examples = [
    '$ rnbuilder upload --client nehamsob',
    '$ rnbuilder upload --client nehamsob --target android --env prod',
    '$ rnbuilder upload --client nehamsob --file /path/to/app.ipa',
  ];

  static flags = {
    help: Flags.help({ char: 'h' }),
    client: Flags.string({
      char: 'c',
      description: 'Client to upload for',
      required: true,
    }),
    target: Flags.string({
      char: 't',
      description: 'Platform to upload',
      options: ['ios', 'android'],
      default: 'ios',
    }),
    env: Flags.string({
      char: 'e',
      description: 'Environment: prod, staging, dev',
      default: 'prod',
    }),
    file: Flags.string({
      char: 'f',
      description:
        'IPA or AAB to upload. Default: newest kept file for the client',
    }),
  };

  findKeptFile(client: string, target: string, extension: string) {
    const prefix = `rnbuilder-${client}-${target}-`;
    const tmp = os.tmpdir();
    const files = fs
      .readdirSync(tmp)
      .filter(name => name.startsWith(prefix) && name.endsWith(`.${extension}`))
      .map(name => path.join(tmp, name))
      .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
    return files[0];
  }

  async run() {
    const { flags } = await this.parse(Upload);
    const { client, target, env } = flags;
    const deferred = DEFERRED_UPLOADS[target];
    const clientDir = path.join(process.cwd(), 'fastlane/clients', client);
    if (!fs.existsSync(clientDir)) {
      this.error(`Client folder not found: ${clientDir}`, { exit: 1 });
    }

    const file =
      flags.file ?? this.findKeptFile(client, target, deferred.extension);
    if (!file || !fs.existsSync(file)) {
      this.error(
        `No kept .${deferred.extension} found for ${client} ${target}. Pass --file.`,
        { exit: 1 },
      );
    }

    const parameters = buildKeyValuePairs({
      install: false,
      env,
      branch: '',
      distribute: 'store',
      firebase: false,
      version: 'patch',
      json_file: getJsonFile(env),
      client,
      [deferred.uploadOption]: file,
    });
    const command = `bundle exec fastlane ${target} ${
      deferred.lane
    } ${parameters.join(' ')} --env ${env}`;
    this.log(`Uploading ${file}`);
    const result = spawnSync(command, {
      cwd: clientDir,
      shell: true,
      stdio: 'inherit',
      env: {
        ...process.env,
        RNBUILDER_LOG_PREFIX: `${client} ${target}`,
        UPLOAD_FINAL_ATTEMPT: 'true',
      },
    });
    if (result.status !== 0) {
      this.error(`Upload failed. File kept at ${file}`, { exit: 1 });
    }

    if (!flags.file) {
      fs.rmSync(file, { force: true });
    }

    this.log(`Uploaded ${client} ${target}`);
  }
}
