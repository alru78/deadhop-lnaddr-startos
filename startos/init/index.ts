import { configure } from '../actions/configure'
import { actions } from '../actions'
import { restoreInit } from '../backups'
import { dependencies } from '../dependencies'
import { storeJson } from '../fileModels/store.json'
import { setInterfaces } from '../interfaces'
import { sdk } from '../sdk'
import { versionGraph } from '../versions'

// The node can start without its settings: it waits in setup mode and the
// Status page shows its key, which the gateway needs first.
const tasks = sdk.setupOnInit(async (effects) => {
  const store = await storeJson.read().once()
  if (!store?.settings?.LNADDR_NODE_GATEWAYS)
    await sdk.action.createOwnTask(effects, configure, 'important', {
      reason:
        "Open the Status page for this node's key, give it to your gateway, then enter the gateway's key and your addresses here",
    })
})

export const init = sdk.setupInit(
  restoreInit,
  versionGraph,
  setInterfaces,
  actions,
  dependencies,
  tasks,
)

export const uninit = sdk.setupUninit(versionGraph)
