import { sdk } from './sdk'
import { usesBackend, usesTor } from './utils'

// LND or Core Lightning makes the invoices, whichever Configure says: the
// other one is not needed.

// LND: lnaddr reads the credentials it exports for other
// packages (its public volume's `payments` tier) and calls its REST
// interface over the bridge.
const lnd = sdk.Dependency.optional('lnd', {
  description: {
    en_US: 'The Lightning node lnaddr asks for invoices, when LND is chosen.',
  },
  metadata: {
    title: 'LND',
    icon: 'https://raw.githubusercontent.com/Start9Labs/lnd-startos/refs/heads/master/icon.svg',
  },
  versionRange: '>=0.21.6-beta:2',
  kind: 'running',
  healthChecks: ['lnd'],
  enabled: ({ effects }) => usesBackend(effects, 'lnd'),
})

// Core Lightning: the rune it exports for other packages (its public
// volume's `payments` tier, since 26.6.10:3), used over CLNrest on the bridge.
const cln = sdk.Dependency.optional('c-lightning', {
  description: {
    en_US:
      'The Lightning node lnaddr asks for invoices, when Core Lightning is chosen.',
  },
  metadata: {
    title: 'Core Lightning',
    icon: 'https://raw.githubusercontent.com/Start9Labs/cln-startos/refs/heads/master/icon.svg',
  },
  versionRange: '>=26.6.10:3',
  kind: 'running',
  healthChecks: ['lightningd'],
  enabled: ({ effects }) => usesBackend(effects, 'cln'),
})

// The Tor service, for Relays through Tor: required to run while it is on.
const tor = sdk.Dependency.optional('tor', {
  description: {
    en_US:
      'The Tor proxy lnaddr sends relay connections through when Relays through Tor is on.',
  },
  metadata: {
    title: 'Tor',
    icon: 'https://raw.githubusercontent.com/Start9Labs/tor-startos/master/icon.svg',
  },
  versionRange: '>=0.4.9.12:2',
  kind: 'running',
  healthChecks: [],
  enabled: async ({ effects }) => usesTor(effects),
})

export const dependencies = sdk.Dependencies.of()
  .addDependency(lnd)
  .addDependency(cln)
  .addDependency(tor)
