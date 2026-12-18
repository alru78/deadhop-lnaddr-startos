import { T } from '@start9labs/start-sdk'
import profile from '../profile.json'
import { storeJson } from './fileModels/store.json'
import { sdk } from './sdk'

export const uiPort = 8080
/** The user the image runs as (its USER): the image has no /etc/passwd. */
export const nodeUid = 10001

/** Where LND's `payments` tier is mounted, read-only. */
export const lndMount = '/mnt/lnd'
/** Where Core Lightning's `payments` tier is mounted, read-only and never in the node's container. */
export const clnMount = '/mnt/cln'
/** Where the node finds its copy of the Lightning node's credentials, inside its data directory. */
export const credentialsDir = '/data/lnd'

/** The Lightning node chosen in Configure. */
export const usesBackend = async (
  effects: T.Effects,
  backend: 'lnd' | 'cln',
): Promise<boolean> =>
  ((await storeJson.read((s) => s.backend).const(effects)) ?? 'lnd') === backend

/** The settings offered in Configure: profile.json, the same file the Umbrel app is checked against. */
export type Setting = {
  name: string
  label: string
  required: boolean
  services: string[]
  note: string
  options?: string[]
  default?: string
}
export const settings: Setting[] = profile.settings

/**
 * LND's REST interface on the bridge (`<ip>:8080`), or null while LND has
 * none: the host id and port lnd-startos publishes. StartOS answers there
 * with a certificate it issues for the bridge address, signed by the
 * server's local authority, which the node checks against LND's tls.cert.
 */
export const lndRest = (effects: T.Effects) =>
  sdk.host
    .getBridgeAddress(effects, {
      packageId: 'lnd',
      hostId: 'control',
      internalPort: 8080,
    })
    .const()

/**
 * Core Lightning's CLNrest on the bridge (`<ip>:3010`), or null while it is
 * off: the host id and port cln-startos publishes. Plain HTTP, which stays on
 * this server: CLNrest itself serves no TLS on StartOS.
 */
export const clnRest = (effects: T.Effects) =>
  sdk.host
    .getBridgeAddress(effects, {
      packageId: 'c-lightning',
      hostId: 'clnrest',
      internalPort: 3010,
      ssl: false,
    })
    .const()

/**
 * The Tor service's SOCKS proxy (`<ip>:9050` on the bridge), or null while
 * it is not installed: the host id and port tor-startos publishes for
 * dependents.
 */
export const torSocks = (effects: T.Effects) =>
  sdk.host
    .getBridgeAddress(effects, {
      packageId: 'tor',
      hostId: 'socks',
      internalPort: 9050,
      ssl: false,
    })
    .const()

/** Relays through Tor is on in Configure. */
export async function usesTor(effects: T.Effects): Promise<boolean> {
  const on = await storeJson
    .read((s) => s.settings?.LNADDR_NODE_USE_TOR)
    .const(effects)
  return on === 'true'
}
