import { FileHelper } from '@start9labs/start-sdk'
import { chown, mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { storeJson } from './fileModels/store.json'
import { sdk } from './sdk'
import {
  credentialsDir,
  lndMount,
  lndRest,
  nodeUid,
  settings,
  torSocks,
  uiPort,
} from './utils'

const defaultRelays =
  settings.find((s) => s.name === 'LNADDR_NODE_RELAYS')?.default ?? ''

/** A directory on one of this package's volumes, owned by the node's user. */
async function ownDir(path: string) {
  await mkdir(path, { recursive: true })
  await chown(path, nodeUid, nodeUid)
}

const exists = (path: string) =>
  stat(path).then(
    () => true,
    () => false,
  )

export const main = sdk.setupMain(async ({ effects }) => {
  const entered = (await storeJson.read((s) => s.settings).const(effects)) ?? {}

  // StartOS creates volumes as root, and the image runs as its own user with
  // no shell to change that: the package does it here.
  await ownDir(sdk.volumes.main.subpath('node'))
  await ownDir(sdk.volumes.public.subpath(''))
  await ownDir(sdk.volumes.credentials.subpath(''))

  const node = sdk.SubContainer.of(
    effects,
    { imageId: 'node' },
    sdk.Mounts.of()
      .mountVolume({
        volumeId: 'main',
        subpath: 'node',
        mountpoint: '/data',
        readonly: false,
      })
      .mountVolume({
        volumeId: 'credentials',
        subpath: null,
        mountpoint: credentialsDir,
        readonly: true,
      })
      .mountVolume({
        volumeId: 'public',
        subpath: null,
        mountpoint: '/public',
        readonly: false,
      })
      // LND's credentials for other packages: the `payments` tier, the
      // narrowest one that can make invoices. It can also pay, so the node
      // keeps it to itself; lnaddr only ever creates and looks up invoices.
      .mountDependency({
        dependencyId: 'lnd',
        volumeId: 'public',
        subpath: 'payments',
        mountpoint: lndMount,
        readonly: true,
      }),
    'node',
  )
  const page = sdk.SubContainer.of(
    effects,
    { imageId: 'node' },
    sdk.Mounts.of().mountVolume({
      volumeId: 'public',
      subpath: null,
      mountpoint: '/public',
      readonly: true,
    }),
    'page',
  )

  // LND's macaroon and certificate, copied into this package's own
  // credentials volume (not backed up), owner-only for the node's user:
  // LND writes them as root. Watching them restarts the node when LND
  // rotates its macaroon or reissues its certificate.
  const rootfs = await node.rootfs
  const macaroonPath = `${rootfs}${lndMount}/payments.macaroon`
  const certPath = `${rootfs}${lndMount}/tls.cert`
  await FileHelper.string(macaroonPath).read().const(effects)
  await FileHelper.string(certPath).read().const(effects)
  let credentials = false
  if ((await exists(macaroonPath)) && (await exists(certPath))) {
    for (const [from, name] of [
      [macaroonPath, 'payments.macaroon'],
      [certPath, 'tls.cert'],
    ]) {
      const to = sdk.volumes.credentials.subpath(name)
      await writeFile(to, await readFile(from), { mode: 0o600 })
      await chown(to, nodeUid, nodeUid)
    }
    credentials = true
  }
  const rest = await lndRest(effects)

  // The node: only outbound connections, to the relays and to LND over the
  // bridge. Until it has a gateway and LND, it waits in setup mode and the
  // Status page says what is missing.
  const env: Record<string, string> = {
    LNADDR_NODE_DATA_DIR: '/data',
    LNADDR_NODE_PUBLIC_DIR: '/public',
    LNADDR_NODE_RELAYS: defaultRelays,
    ...entered,
  }
  // What only this package knows: StartOS runs the node, LND is StartOS's on
  // this server (mainnet: the only chain StartOS's Bitcoin runs), and where
  // the Tor service's proxy is.
  env.LNADDR_NODE_PLATFORM = 'startos'
  env.LNADDR_NODE_NETWORK = 'bitcoin'
  if (rest && credentials) {
    env.LNADDR_NODE_BACKEND = 'lnd'
    env.LNADDR_NODE_BACKEND_URL = `https://${rest}`
    env.LNADDR_NODE_BACKEND_SECRET_FILE = `${credentialsDir}/payments.macaroon`
    // The bridge presents StartOS's certificate for its address, not LND's
    // own; LND's tls.cert holds the authority that signs both.
    env.LNADDR_NODE_BACKEND_TLS_CA_FILE = `${credentialsDir}/tls.cert`
  }
  const tor = await torSocks(effects)
  if (tor) env.LNADDR_NODE_TOR_PROXY = `socks5://${tor}`

  return sdk.Daemons.of(effects)
    .addDaemon('node', {
      subcontainer: node,
      exec: { command: sdk.useEntrypoint(), env },
      ready: {
        display: 'Lightning address node',
        gracePeriod: 120_000,
        fn: async () => {
          const ready = await node.exec(['/lnaddr-node', 'ready'], {
            env: { LNADDR_NODE_PUBLIC_DIR: '/public' },
          })
          if (ready.exitCode === 0)
            return { result: 'success', message: 'Serving through its relays' }
          if (!rest || !credentials)
            return { result: 'loading', message: 'Waiting for LND' }
          if (await exists(sdk.volumes.public.subpath('node.pubkey')))
            return {
              result: 'loading',
              message:
                'Waiting for its settings: open the Status page, then Configure',
            }
          return { result: 'starting', message: null }
        },
      },
      requires: [],
    })
    .addDaemon('page', {
      subcontainer: page,
      exec: {
        command: ['/lnaddr-node', 'page'],
        env: {
          LNADDR_NODE_PLATFORM: 'startos',
          LNADDR_NODE_PUBLIC_DIR: '/public',
          LNADDR_NODE_PAGE_LISTEN: `0.0.0.0:${uiPort}`,
        },
      },
      ready: {
        display: 'Status page',
        gracePeriod: 30_000,
        fn: () =>
          sdk.healthCheck.checkPortListening(effects, uiPort, {
            successMessage: 'The status page is ready',
            errorMessage: 'The status page is not ready',
          }),
      },
      requires: [],
    })
})
