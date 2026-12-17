import { Command, Flags } from '@oclif/core';
import { runGcpSetup } from '../utils/setup/gcp';

export default class SetupGcp extends Command {
  static description = 'Setup GCP service account impersonation';

  static flags = {
    help: Flags.help({ char: 'h' }),
  };

  async run() {
    const status = runGcpSetup();
    if (status !== 0) {
      this.exit(status ?? 1);
    }
  }
}
