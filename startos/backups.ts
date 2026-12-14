import { sdk } from './sdk'

// main holds the node's Nostr key, its invoice record and the settings.
// public is rewritten from them at every start, and LND's credentials are
// copied again from LND at every start.
export const { createBackup, restoreInit } = sdk.setupBackups(async () =>
  sdk.Backups.ofVolumes('main'),
)
