# Solieum Testnet Builder Bounty

Work for the Solieum testnet builder bounty (DoraHacks): testnet transfers,
a CradleScript contract, and a fixed vulnerable contract — plus an honest
write-up of what got in the way (`WRITEUP.md`).

## Contents

- `transfer.js` — testnet transfers with @solana/web3.js (0.01 SOL sent,
  result read back with `getSignatureStatuses` / `getBalance`, one failing
  transfer refused with the program's own error). Run log:
  `transfer-run-01.log`.
- `my-counter.cradle` — Counter contract in CradleScript (increment,
  decrement with Underflow guard, getCount). Built in Cradle Studio,
  compiles clean, security gate passed.
- `Counter.sol` + `counter-artifacts.json` — the equivalent Solidity
  (compiled with solc 0.8.35, the same version the Studio uses) used for
  the test deployment, since the Studio UI does not expose the raw
  bytecode/ABI and its deploy flow needs a wallet login that is broken
  site-side (see `WRITEUP.md`).
- `deploy-counter.js` — deploys the Counter to Sepolia and runs the test
  calls (increment, increment, getCount, decrement, getCount). Run log:
  `vps-chrome-run.log`. Result: PASS (getCount 2, then 1).
- `my-reentrant_vault.cradle` — the fixed `reentrant_vault` sample
  (owner check moved before the balance update and payout, `no_reentry`
  added; USVE CEI-001 cleared). Original vulnerable file:
  `reentrant_vault.cradle`.

## Test results

- Transfers (Solieum testnet): 0.01 SOL sent, signature
  `4PZ2vAK9LKRM7uuqH3ND9XrSapiAdBwGin7dQ5LBghBMhNgwsR7dxuiikVVhpFp4NfrAt9gawfKbxRKLRkJjbuVE`,
  recipient delta exactly 0.01; failing transfer refused with program
  error 0x1 "insufficient lamports", paid nothing.
- Counter (Sepolia): contract
  `0x512Eeb38Eca7Bc2AA700C507a08FC18d44c35010`, deploy tx
  `0x1723c85441a6842f88c4cb73428a19c1220d4b05f2f21843f623dceef17ecd98`;
  getCount = 2 after two increments, getCount = 1 after one decrement.

No funds on mainnet were used anywhere; all wallets are throwaway testnet
wallets. Private keys are NOT in this repo.
