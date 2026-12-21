import { IMPOSSIBLE, VersionGraph, VersionInfo } from '@start9labs/start-sdk'
import release from '../../release.json'
import history from './history.json'

// The version comes from release.json (`just bump` writes it), and every
// earlier one from history.json, which `just bump` appends to. No release so
// far changes the data, so no migration does anything.
const info = (version: string, notes: string) =>
  VersionInfo.of({
    // Checked when the package is built; the type only checks literals.
    version: version as never,
    releaseNotes: { en_US: notes },
    migrations: { up: async () => {}, down: IMPOSSIBLE },
  })

// Unofficial build: a prerelease revision, so deadhop's next official
// revision still counts as an update.
export const current = info(`${release.version}:1-alpha.1`, release.notes)

export const versionGraph = VersionGraph.of({
  current,
  other: (history as { version: string; notes: string }[]).map((h) =>
    info(h.version, h.notes),
  ),
})
