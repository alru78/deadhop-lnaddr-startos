# deadhop lnaddr

> **Beta.** deadhop lnaddr is beta software, and there could be bugs. It has only been tested
> with small amounts: start small, with sums you can afford to lose. Known problems are in the
> open issues: https://github.com/deadhop/lnaddr/issues

This service is the node half of a Lightning address (you@yourdomain.com). It makes invoices
with LND on this server for your gateway, which it reaches only through Nostr relays. It opens
no port.

## Before you start

A Lightning address is a web address, so it needs a public host with your domain. Run
`lnaddr-gateway` there and have its public key ready (`lnaddr-gateway pubkey` prints it):
https://deadhop.run/docs/lnaddr/quickstart.html

LND must be installed, with its wallet created and unlocked.

## Set it up

1. Start the service and open the **Status page** interface. It shows this node's public key.
2. On the gateway, add that key (`LNADDR_GATEWAY_NODE`).
3. **Actions & Config → Configure**: enter the gateway's public key and the addresses this node
   serves (the names before the @), and save. The node restarts and starts serving.
4. Check the Status page, then ask your gateway for a small invoice and pay it.

## The credential

StartOS's LND has no invoice-only macaroon for other services. This service uses its
`payments` macaroon, which can also send payments; lnaddr only creates and looks up invoices.
The copy it keeps is not in its backup.

## Backups

The backup holds the node's Nostr key, its invoice record and your settings. LND's credentials
are copied again from LND at each start.

More: https://deadhop.run/docs/lnaddr/
