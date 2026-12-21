import { setupManifest } from '@start9labs/start-sdk'
import release from '../../release.json'

// The image reference comes from release.json, which only `just bump` writes.
// One image runs both processes: the node and its status page.
export const manifest = setupManifest({
  id: 'deadhop-lnaddr',
  title: 'deadhop lnaddr (unofficial build)',
  license: 'MIT',
  packageRepo: 'https://github.com/alru78/deadhop-lnaddr-startos',
  upstreamRepo: 'https://github.com/deadhop/lnaddr',
  marketingUrl: 'https://deadhop.run/docs/lnaddr/',
  donationUrl: null,
  description: {
    short: {
      en_US:
        'Unofficial build: a Lightning address for your LND or Core Lightning node. Needs your own lnaddr-gateway.',
    },
    long: {
      en_US:
        "Unofficial build by alru78, not published by deadhop: deadhop lnaddr 0.2.1 (lnaddr-node, the same image as the official package 0.2.1:0) plus Core Lightning support, merged upstream in deadhop-lnaddr-startos#5 but not released yet, built with start-sdk 5.0.1. Tested with Core Lightning on StartOS 0.4.3; the LND path is unchanged from the official package but not re-tested with this build. Source: https://github.com/alru78/deadhop-lnaddr-startos (branch unofficial/sdk5). It does nothing on its own: it needs lnaddr-gateway on a public host with your domain, and there is no StartOS package for the gateway yet. Build it from https://github.com/deadhop/lnaddr at tag v0.2.1 with: docker build --target gateway -t deadhop-lnaddr-gateway . (setup guide: https://deadhop.run/docs/lnaddr/gateway.html). From lnaddr v0.2.2 on, deadhop publishes a ready image, ghcr.io/deadhop/lnaddr-gateway. Beta: deadhop lnaddr is beta software, and there could be bugs. It has only been tested with small amounts, so start small, with sums you can afford to lose. Known problems are in the open issues at https://github.com/deadhop/lnaddr/issues. A Lightning address (you@yourdomain.com) is a web address, so it needs a public host with your domain: run lnaddr-gateway there. This package is the other half, lnaddr-node, next to LND or Core Lightning on this server. It opens no port: your gateway asks it for invoices over Nostr relays, encrypted end to end, using ContextVM (MCP over Nostr), and checks every invoice before a payer's wallet sees it.",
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
