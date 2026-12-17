import { Command, Flags } from '@oclif/core';
import * as shell from 'shelljs';
import { getDirectories } from '../utils/common';

export default class MatchNuke extends Command {
  static description = 'Nuke certificates';

  static examples = [
    `$ rnbuilder match-check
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
    if (clients.length > 0) {
      clients.forEach(client => {
        const envPath = `fastlane/clients/${client}/fastlane`;
        shell.cd(envPath);
        shell.exec('bundle exec fastlane google_key');
        shell.cd('../../../../');
        shell.exec('pwd');
      });
    } else {
      shell.cd('fastlane');
      shell.exec('bundle exec fastlane google_key');
      shell.cd('..');
    }
  }
}
