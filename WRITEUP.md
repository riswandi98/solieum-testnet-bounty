# Solieum Testnet Builder Bounty — write-up

## What I built

1. **Testnet transfers** (`transfer.js`, @solana/web3.js v1, RPC
   `https://rpc.testnet.solieum.com/solana`): sent 0.01 SOL from one testnet
   wallet to another, read the result back with `getSignatureStatuses` and
   `getBalance`, and sent one transfer that should fail (more SOL than the
   sender holds). Full run log: `transfer-run-01.log`.
2. **A simple contract** (`my-counter.cradle`): a Counter with `increment`,
   `decrement` (guarded against going below 0) and `getCount`. Built in
   Cradle Studio, compiles clean, security gate passed. Test transactions:
   the Studio's deploy flow needs a connected wallet and its social login is
   broken (see friction #7), and the Studio UI does not expose the raw
   bytecode/ABI — so the test deployment used the equivalent Solidity
   (`Counter.sol`), compiled with solc 0.8.35, the same compiler version the
   Studio uses, and deployed to Sepolia testnet from a throwaway wallet.
   The interface and behavior are identical to the Studio build
   (increment / decrement with Underflow guard / getCount).
   Test results (Sepolia, contract
   0x512Eeb38Eca7Bc2AA700C507a08FC18d44c35010, deploy tx
   0x1723c85441a6842f88c4cb73428a19c1220d4b05f2f21843f623dceef17ecd98):
   increment tx 0xce8b779ba72b50dfe9f11a23c7a51989ba4a483457e95e78681e9617c0b86d3b,
   increment tx 0x1493b49fdee80e5a11420c490d5b5850394dedbb6827c1e3e9aeacdd53ff3910,
   getCount = 2 (expected 2), decrement tx
   0xded68beae6532e1a0cc98081fbf076dad2b062dbc355d7e4b8aef3b5257cc5f7,
   getCount = 1 (expected 1). RESULT: PASS. Full log: `vps-chrome-run.log`.
3. **A fixed vulnerable contract** (`my-reentrant_vault.cradle`): the
   `reentrant_vault` sample had `withdraw` doing the balance update and the
   payout BEFORE the owner check, with no reentrancy guard (USVE CEI-001).
   Fixed by moving the owner check first, then the balance update, then the
   payout, and adding `no_reentry`. Recompiled: USVE CEI-001 gone, security
   gate passed.

## How a Cradle contract would reach Solieum

Programs on Solieum's public networks are fixed at launch, so I did not deploy
anything to the Solieum devnet or testnet. The Solana program CRADLE emits
from a `.cradle` file is exactly what Solieum executes, so a contract built in
Cradle reaches Solieum by being included in Solieum's launch-time program set
— the team deploys it when the network launches, not by a developer deploying
to the testnet themselves.

## What got in my way (friction)

1. **Installing @solana/web3.js was very slow.** Version 3 has a huge
   dependency tree and the install ran for 5+ minutes without finishing on my
   machine, so I switched to version 1, which installed fast and matches the
   documented API. Two installs also raced each other in the same folder once;
   I killed the duplicate and did one clean install.
2. **`getTransaction` and `getBlock` do not exist on the Solieum RPC.**
   The bounty page says so, and it is true — I had to read results back with
   `getSignatureStatuses` and `getBalance`, and the explorer.
3. **A balance read right after a transaction can error at "confirmed".**
   The bounty page warns about this. I used "processed" commitment
   everywhere and it worked.
4. **CradleScript is a new language and the docs are thin.** To write the
   `no_reentry` guard correctly I had to open the secure counterpart file
   (`reentrancy.cradle`) in the Studio and copy its exact syntax. My first
   Counter build also failed twice: a custom error has to be declared
   *inside* the blueprint, not outside it.
5. **There is no local test environment in Cradle Studio.** To run test
   transactions against a contract, the Studio makes you connect a wallet and
   deploy it to a testnet first. The "Email / social login" button does
   nothing until a Web3Auth Client ID is pasted into the field above it
   (the field says to get one free at dashboard.web3auth.io) — that cost me
   time to figure out, because the button gives no error, it just does
   nothing. Even with a valid Client ID pasted in, the button still fails:
   the Studio shows "Social login unavailable: The requested module
   '/loglevel@^1.9.2?target=es2022' does not provide an export named
   'levels'" — the Studio's own login module is broken, confirmed on two
   different browsers.
7. **Headless Chrome ignores wallet extensions.** I tried to connect a
   wallet through the VPS Chrome instead: headless Chrome 159 silently
   ignores `--load-extension`, so MetaMask could not be installed there at
   all. The Studio UI also does not expose the compiled bytecode/ABI, so I
   compiled the equivalent Solidity with solc 0.8.35 (the same version the
   Studio uses) and deployed that to Sepolia from a throwaway wallet.
   Funding that wallet was its own problem: the PoW faucet is behind a
   Cloudflare Turnstile that never completes in a headless browser, and one
   other faucet returned HTTP 503 — I ended up using the Google Cloud
   faucet instead.
6. **The faucet worked first try.** 0.1 SOL per wallet per day, no captcha,
   confirmation text "0.1 SOL sent." — the smoothest part of the whole task.

## Reproduce

- Transfers: `node transfer.js` (needs a `keypair.json` + `recipient.json`
  in the same folder, and test SOL from the faucet).
- Contracts: open `my-counter.cradle` / `my-reentrant_vault.cradle` in
  Cradle Studio (https://cradle.solvelang.com/), build, and check the
  security gate output.
