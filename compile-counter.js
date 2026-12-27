// Compile Counter.sol with solc 0.8.35 (same version the Studio uses) and
// generate a throwaway EVM wallet for the Sepolia deployment.
// Writes: /root/solieum/counter-artifacts.json {abi, bytecode}
//         /root/solieum/throwaway-evm-key.json {address, privateKey} (mode 600)
// Prints ONLY the wallet address — never the private key.
const solc = require("solc");
const fs = require("fs");
const { ethers } = require("ethers");

const source = fs.readFileSync("/root/solieum/Counter.sol", "utf8");
const input = {
  language: "Solidity",
  sources: { "Counter.sol": { content: source } },
  settings: {
    optimizer: { enabled: false },
    outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } },
  },
};
const output = JSON.parse(solc.compile(JSON.stringify(input)));
if (output.errors) {
  for (const e of output.errors) console.log(e.severity + ":", e.formattedMessage);
  if (output.errors.some((e) => e.severity === "error")) process.exit(1);
}
const contract = output.contracts["Counter.sol"]["Counter"];
const artifacts = { abi: contract.abi, bytecode: "0x" + contract.evm.bytecode.object };
fs.writeFileSync("/root/solieum/counter-artifacts.json", JSON.stringify(artifacts, null, 2));
console.log("bytecode bytes:", (contract.evm.bytecode.object.length / 2));
console.log("abi entries:", contract.abi.length);
console.log("abi functions:", contract.abi.filter((x) => x.type === "function").map((x) => x.name).join(","));

// Throwaway wallet (testnet only).
const wallet = ethers.Wallet.createRandom();
fs.writeFileSync("/root/solieum/throwaway-evm-key.json", JSON.stringify({ address: wallet.address, privateKey: wallet.privateKey }));
fs.chmodSync("/root/solieum/throwaway-evm-key.json", 0o600);
console.log("THROWAWAY_ADDRESS", wallet.address);
console.log("COMPILE_AND_WALLET_DONE");
