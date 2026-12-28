# EVM Wallets and Contracts

This branch gives the web app what the front end of a dApp needs: connecting an
injected wallet, reading a chain on the server, and sending transactions. It is
the front end only. Contracts live in a repository of their own, because several
apps call the same contract and a deployed one changes on another schedule. What
crosses over is an address and an ABI.

It uses [viem](https://viem.sh) and no wallet library.

## Try It

```sh
nps dev.web   # http://localhost:3000/showcase/wallet
```

The demo reads the ETH and WETH balances of the connected account on Sepolia and
wraps 0.0001 ETH. It needs a wallet with a little Sepolia ETH from a faucet.

A phone cannot open `localhost`, and the wallet apps open `https` pages. To try
the app links, use a preview deployment or an HTTPS tunnel.

## What a Person Sees

The kind of device decides, not the width of the window. An iPad counts as a
phone.

| Wallets in the browser             | Phone or tablet                                      | Computer                                       |
| ---------------------------------- | ---------------------------------------------------- | ---------------------------------------------- |
| None                               | Links that reopen the page in each known wallet app  | Links to the official download pages           |
| Only unknown ones, such as Brave's | Those to connect, with the app links open under them | Those to connect, with the download links open |
| A known one                        | That one to connect, the other app links folded      | That one to connect, the other links folded    |

Known wallets are MetaMask, Phantom and Rabby. Every other wallet that follows
[EIP-6963](https://eips.ethereum.org/EIPS/eip-6963) can be connected too.
`window.ethereum` is offered only while no wallet announces itself that way.

In Brave on an iPhone or iPad the app links differ. The usual ones are universal
links, which Brave opens as web pages in a private tab, and MetaMask's page then
leads to the App Store. The links there use each app's own URL scheme instead.
Brave asks before it switches to the app, which the page says, and without the
app such a link leads nowhere, so a download link stands beside each.

After a reload the page reconnects without a prompt, unless the person
disconnected in that tab. Addresses are never stored.

## Configure

Paths are under `apps/web/src/`.

| To change                      | Edit                                                                                         |
| ------------------------------ | -------------------------------------------------------------------------------------------- |
| The chain                      | `config/chain.ts`, together with the addresses in `contracts/`                               |
| The RPC endpoint               | `WEB_RPC_URL`, a node of that same chain                                                     |
| The known wallets              | `components/Wallet/knownWallets.ts`, with the icon in `public/wallets/`                      |
| The copy, or its translation   | `components/Wallet/messages.ts`                                                              |
| What the app links carry along | `linkQueryParams` of `WalletProvider`, such as `['ref']`; other query parameters are dropped |

Without `WEB_RPC_URL` the server uses the chain's public node, which is rate
limited. Set your own before real people use the app.

## Call Your Own Contract

1. Copy the address and the ABI from the contract's repository into
   `contracts/<name>.ts`, the ABI `as const`. Keep only the functions the app
   calls; the rest would ship to the browser too.
2. Read it on the server with `getRpcClient()` in `server/<name>.ts`, and hand
   the result to a server component or a route handler. `server/weth.ts` and
   `app/api/showcase/weth/route.ts` are the example.
3. Put the page in the `(app)/(wallet)` route group, whose layout holds the
   `WalletProvider`.
4. Send a transaction with `useTransaction`:

```tsx
const request: TransactionRequest = {
  to: SHOP_ADDRESS,
  data: encodeFunctionData({
    abi: shopAbi,
    functionName: 'pay',
    args: [order.id],
  }),
  value: order.priceWei,
};

const { status, send } = useTransaction({
  id: `pay:${order.id}`,
  provider,
  address,
  chain: appChain,
  onConfirmed: reload,
});

<Button onClick={() => send(request)}>Pay</Button>
<TransactionNotice status={status} chain={appChain} />
```

`address` and `provider` come from `useWallet()`. `address` is `null` until a
wallet is connected, so this belongs in a component that is rendered once it is
there. `WalletDemo.tsx` and `WethDemo.tsx` show the whole of it, with a summary
of what will be sent. Show an amount to pay with viem's `formatEther`;
`formatEth` in `lib/ether.ts` cuts a balance to six decimals.

Before it sends, the hook makes the wallet use the chain, adding it when the
wallet does not have it, and checks that the wallet has that account selected.

A transaction outlives the component that sent it. The page remembers it under
its `id`, the account and the chain until the next one, so a person who changes
the account or the page comes back to it, not to a button that pays twice. The
`id` names the one thing the transaction is for: with the same `id` for two
orders, the second would show the payment of the first.

## Before Production

- **A connected address proves nothing.** Anyone can send any address to your
  server. To know who is there, have them sign a message
  ([Sign-In with Ethereum](https://viem.sh/docs/siwe/utilities/createSiweMessage))
  and verify it on the server.
- **Keep the RPC URL on the server.** It can carry a provider key. Never give it
  a `NEXT_PUBLIC_` name. A wallet that has to add the chain gets its public
  definition from viem instead.
- **Refuse a second payment where it counts.** The page prevents one by mistake,
  within one page load. It cannot prevent one from another account, tab or
  device: the contract, or the server that delivers, has to check.
- **Limit requests at the edge.** `server/rateLimit.ts` counts per process. It
  keeps a demo from draining an RPC quota and is no protection against an
  attack.
- **Check what stands in front of the app.** The limit tells callers apart by
  the last entry of `X-Forwarded-For`. That is the caller's address only when
  every request comes through exactly one proxy that adds or overwrites the
  header. A caller that reaches the app directly can avoid the limit. Behind a
  CDN, or a load balancer that also adds its own address, many callers share one
  window, and a busy one locks out the rest: change the entry that
  `lib/clientIp.ts` reads.
- **Try real wallets.** The E2E tests use stand-ins. On the wallets you support,
  connect, disconnect and reload, decline, start from another network, and change
  the network and the account while a transaction is pending. Open each app link
  on an iPhone and an Android phone, and in a private tab of Brave on an iPhone.

## Limits

- Injected wallets only: a browser extension or a wallet app's own browser.
  WalletConnect is not supported, so a computer cannot connect to a wallet on a
  phone by QR code.
- EVM chains only.
- No documentation describes Rabby's app link or the URL schemes used in Brave on
  iOS, so they may change without notice. They are read from the source of the
  apps, except Phantom's scheme, which is the one other sites use.
- A reload forgets a transaction that is under way, and another tab does not know
  about it. The wallet lists it.
- The receipt is read through the wallet. While the wallet is on another network,
  the page cannot see the outcome; it says so and waits until the wallet is back.
- A transaction that is sped up or canceled in the wallet gets a new hash. The
  page keeps waiting for the old one and gives up after ten minutes.

## Tests

`e2e/standInWallet.ts` installs wallets that answer from memory, and
`e2e/standInWeth.ts` stands in for the balances endpoint, so no test reaches a
node. `e2e/braveOnIphone.ts` makes the page take its browser for Brave on an
iPhone. The unit tests use `src/tests/helpers/fakeWallet.ts`.

## Remove the Demo

Delete these under `apps/web/`:

- `src/app/(app)/(wallet)/showcase/` and `src/app/api/showcase/`
- `src/server/weth.ts`, `src/contracts/weth.ts` and `src/types/weth.ts`
- `src/app/(app)/showcase/_components/WalletSection.tsx`, its export in the
  `index.ts` beside it and its use in `showcase/page.tsx`
- `src/tests/app/showcase/wallet/`, `src/tests/app/api/` and
  `src/tests/app/showcase/WalletSection.test.tsx`
- `e2e/weth.spec.ts`, `e2e/standInWeth.ts` and `e2e/connectedWallet.ts`
- the wallet entries in the lists of `e2e/layout.spec.ts`, `e2e/a11y.spec.ts` and
  `e2e/vrt.spec.ts`, with the `wallet-*` baselines

The connection stays, and so do its tests. Point `e2e/wallet.spec.ts`, and the
wallet chooser and wallet apps tests in `e2e/layout.spec.ts`, at a page of your
own that renders `ConnectWallet`; the keyboard test in the first expects the
heading that page passes as `focusFallbackRef`.
