import { sdk } from './sdk'

// main holds the node's Nostr key, its invoice record and the settings.
// public is rewritten from them at every start, and the Lightning
// node's credentials are copied again from it at every start.
export const { createBackup, restoreInit } = sdk.setupBackups(async () =>
  sdk.Backups.ofVolumes('main'),
)
