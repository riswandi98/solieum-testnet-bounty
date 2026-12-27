// Deploy the Counter to Sepolia testnet and run the 5 test calls.
// Reads: /root/solieum/throwaway-evm-key.json, /root/solieum/counter-artifacts.json
// Writes: /root/solieum/vps-chrome-run.log (full run log)
// Needs: the throwaway wallet funded with >= ~0.01 Sepolia ETH first.
const { ethers } = require("ethers");
const fs = require("fs");

const RPCS = [
  "https://ethereum-sepolia-rpc.publicnode.com",
  "https://rpc.sepolia.org",
  "https://eth-sepolia.public.blastapi.io",
];
const LOG = "/root/solieum/vps-chrome-run.log";
const log = (s) => {
  console.log(s);
  fs.appendFileSync(LOG, s + "\n");
};

async function main() {
  fs.writeFileSync(LOG, "");
  const key = JSON.parse(fs.readFileSync("/root/solieum/throwaway-evm-key.json", "utf8"));
  const art = JSON.parse(fs.readFileSync("/root/solieum/counter-artifacts.json", "utf8"));
  log("deployer: " + key.address);
  log("network: Sepolia testnet (chain id 11155111)");

  let provider = null;
  for (const url of RPCS) {
    try {
      const p = new ethers.JsonRpcProvider(url);
      await p.getBlockNumber();
      provider = p;
      log("rpc: " + url);
      break;
    } catch (e) { log("rpc failed: " + url); }
  }
  if (!provider) throw new Error("no working Sepolia RPC");

  const wallet = new ethers.Wallet(key.privateKey, provider);
  const bal = await provider.getBalance(wallet.address);
  log("deployer balance: " + ethers.formatEther(bal) + " Sepolia ETH");
  if (bal < ethers.parseEther("0.002")) throw new Error("insufficient funds - need >= 0.002 Sepolia ETH");

  // Deploy.
  const factory = new ethers.ContractFactory(art.abi, art.bytecode, wallet);
  log("deploying Counter...");
  const contract = await factory.deploy();
  await contract.waitForDeployment();
  const addr = await contract.getAddress();
  const deployTx = contract.deploymentTransaction();
  log("contract address: " + addr);
  log("deploy tx: " + deployTx.hash);
  log("explorer: https://sepolia.etherscan.io/address/" + addr);
  await deployTx.wait();
  log("deploy confirmed");

  // Test calls: increment, increment, getCount, decrement, getCount.
  const tx1 = await contract.increment();
  await tx1.wait();
  log("increment #1 tx: " + tx1.hash);
  const tx2 = await contract.increment();
  await tx2.wait();
  log("increment #2 tx: " + tx2.hash);
  const c1 = await contract.getCount();
  log("getCount after 2 increments: " + c1.toString() + " (expected 2)");
  const tx3 = await contract.decrement();
  await tx3.wait();
  log("decrement tx: " + tx3.hash);
  const c2 = await contract.getCount();
  log("getCount after decrement: " + c2.toString() + " (expected 1)");

  const balEnd = await provider.getBalance(wallet.address);
  log("deployer balance at end: " + ethers.formatEther(balEnd) + " Sepolia ETH");
  log("RESULT: " + (c1.toString() === "2" && c2.toString() === "1" ? "PASS" : "FAIL"));
  log("DONE");
}

main().catch((e) => {
  log("SCRIPT ERROR: " + (e && e.message ? e.message : e));
  process.exit(1);
});
