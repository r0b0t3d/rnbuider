import { Command, Flags } from '@oclif/core';
import * as shell from 'shelljs';
import {
  buildKeyValuePairs,
  getDirectories,
  getJsonFile,
} from '../utils/common';

export default class MatchNuke extends Command {
  static description = 'Check live versions';

  static examples = [
    `$ rnbuilder check-version
    Nuke certificates ./src/match-check.ts!
`,
  ];

  static flags = {
    help: Flags.help({ char: 'h' }),
    client: Flags.string({
      char: 'c',
      description: 'Select client that you want to sync udids',
    }),
  };


  async run() {
    const clients = getDirectories('./fastlane/clients');
    const jsonFile = getJsonFile('prod');
    const parameters: any = buildKeyValuePairs({
      json_file: jsonFile,
    });
    clients.forEach(client => {
      const envPath = `fastlane/clients/${client}/fastlane`;
      shell.cd(envPath);
      shell.exec(`bundle exec fastlane check_version ${parameters.join(' ')}`);
      shell.cd('../../../../');
      shell.exec('pwd');
    });
  }
}
