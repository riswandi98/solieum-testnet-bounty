// Counter.sol — hand-written equivalent of the Studio-generated Solidity for
// my-counter.cradle (CradleScript). The Studio compiles my-counter.cradle to
// Solidity with solc 0.8.35 (verified: "compiled with v0.8.35+commit.47b9dedd
// — 2 finding(s), 6 ABI, 786 bytes"); the Studio UI does not expose the raw
// bytecode/ABI for download, so this file mirrors the lowering exactly:
//   store count: u64 = 0            -> uint64 public count
//   error Underflow                 -> error Underflow()
//   action increment / checked_add  -> count += 1 (Solidity 0.8 checked math)
//   ensure(count > 0, Underflow)    -> if (count == 0) revert Underflow()
//   read action getCount() -> u64   -> function getCount() view returns (uint64)
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.35;

contract Counter {
    error Underflow();

    uint64 public count;

    function increment() public {
        count += 1;
    }

    function decrement() public {
        if (count == 0) revert Underflow();
        count -= 1;
    }

    function getCount() public view returns (uint64) {
        return count;
    }
}
