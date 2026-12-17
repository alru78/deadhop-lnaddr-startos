import { setupManifest } from '@start9labs/start-sdk'
import release from '../../release.json'

// The image reference comes from release.json, which only `just bump` writes.
// One image runs both processes: the node and its status page.
export const manifest = setupManifest({
  id: 'deadhop-lnaddr',
  title: 'deadhop lnaddr',
  license: 'MIT',
  packageRepo: 'https://github.com/deadhop/deadhop-lnaddr-startos',
  upstreamRepo: 'https://github.com/deadhop/lnaddr',
  marketingUrl: 'https://deadhop.run/docs/lnaddr/',
  donationUrl: null,
  description: {
    short: {
      en_US: 'A Lightning address for your node, with no open port.',
    },
    long: {
      en_US:
        "Beta: deadhop lnaddr is beta software, and there could be bugs. It has only been tested with small amounts, so start small, with sums you can afford to lose. Known problems are in the open issues at https://github.com/deadhop/lnaddr/issues. A Lightning address (you@yourdomain.com) is a web address, so it needs a public host with your domain: run lnaddr-gateway there. This package is the other half, lnaddr-node, next to LND or Core Lightning on this server. It opens no port: your gateway asks it for invoices over Nostr relays, encrypted end to end, using ContextVM (MCP over Nostr), and checks every invoice before a payer's wallet sees it.",
    },
  },
  // credentials: LND's macaroon and certificate, or Core Lightning's narrowed
  // rune, copied at each start and never backed up.
  volumes: ['main', 'public', 'credentials'],
  images: {
    node: {
      source: { dockerTag: release.images.node },
      arch: ['x86_64', 'aarch64'],
      emulateMissing: false,
    },
  },
})
