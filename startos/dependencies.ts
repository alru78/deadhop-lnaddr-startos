import { sdk } from './sdk'
import { usesTor } from './utils'

// LND makes the invoices. lnaddr reads the credentials it exports for other
// packages (its public volume's `payments` tier) and calls its REST
// interface over the bridge.
const lnd = sdk.Dependency.required('lnd', {
  description: {
    en_US: 'The Lightning node lnaddr asks for invoices.',
  },
  metadata: {
    title: 'LND',
    icon: 'https://raw.githubusercontent.com/Start9Labs/lnd-startos/refs/heads/master/icon.svg',
  },
  versionRange: '>=0.21.6-beta:2',
  kind: 'running',
  healthChecks: ['lnd'],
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
  .addDependency(tor)
