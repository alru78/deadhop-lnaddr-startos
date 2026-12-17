import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

/**
 * StartOS state: which Lightning node makes the invoices (LND until chosen
 * otherwise), and the values entered in Configure (setting name → value).
 */
export const shape = z.looseObject({
  backend: z.enum(['lnd', 'cln']).catch('lnd'),
  settings: z.record(z.string(), z.string()).catch({}),
})

export const storeJson = FileHelper.json(
  {
    base: sdk.volumes.main,
    subpath: '/store.json',
  },
  shape,
)
