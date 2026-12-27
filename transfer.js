// Solieum testnet — Task 1: testnet transfers with @solana/web3.js
// RPC: https://rpc.testnet.solieum.com/solana (chain id 6666)
// Notes from the bounty page:
//  - use "processed" commitment (a "confirmed" balance read right after a tx can error)
//  - getTransaction / getBlock are NOT available on this endpoint — read results back
//    with getSignatureStatuses / getBalance, or the explorer (explorer.testnet.solieum.com)
//  - a tx that would fail is refused when submitted, with the program's own error,
//    so it pays nothing.
const {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
  sendAndConfirmTransaction,
} = require("@solana/web3.js");
const fs = require("fs");

const RPC_URL = "https://rpc.testnet.solieum.com/solana";
const EXPLORER = "https://explorer.testnet.solieum.com";

async function main() {
  const connection = new Connection(RPC_URL, "processed");
  const sender = Keypair.fromSecretKey(
    Uint8Array.from(JSON.parse(fs.readFileSync("./keypair.json", "utf8")))
  );
  const recipient = Keypair.fromSecretKey(
    Uint8Array.from(JSON.parse(fs.readFileSync("./recipient.json", "utf8")))
  );
  console.log("sender:   ", sender.publicKey.toBase58());
  console.log("recipient:", recipient.publicKey.toBase58());

  const balBefore = await connection.getBalance(sender.publicKey);
  const recBefore = await connection.getBalance(recipient.publicKey);
  console.log("sender balance before:   ", balBefore / LAMPORTS_PER_SOL, "SOL");
  console.log("recipient balance before:", recBefore / LAMPORTS_PER_SOL, "SOL");

  // --- Transfer 1: 0.01 SOL sender -> recipient ---
  const amount = 0.01 * LAMPORTS_PER_SOL;
  const tx = new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: sender.publicKey,
      toPubkey: recipient.publicKey,
      lamports: amount,
    })
  );
  const sig = await sendAndConfirmTransaction(connection, tx, [sender]);
  console.log("transfer 1 signature:", sig);
  console.log("explorer:", `${EXPLORER}/tx/${sig}`);

  // --- Read the result back (no getTransaction on this endpoint) ---
  const statuses = await connection.getSignatureStatuses([sig]);
  console.log("getSignatureStatuses:", JSON.stringify(statuses.value[0]));
  const balAfter = await connection.getBalance(sender.publicKey);
  const recAfter = await connection.getBalance(recipient.publicKey);
  console.log("sender balance after:   ", balAfter / LAMPORTS_PER_SOL, "SOL");
  console.log("recipient balance after:", recAfter / LAMPORTS_PER_SOL, "SOL");
  console.log(
    "recipient delta:        ",
    (recAfter - recBefore) / LAMPORTS_PER_SOL,
    "SOL (expected 0.01)"
  );

  // --- Transfer 2 (should FAIL): more SOL than the sender holds ---
  // Solieum refuses a failing tx at submission with the program's own error.
  const tooMuch = balAfter + 100 * LAMPORTS_PER_SOL;
  const badTx = new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: sender.publicKey,
      toPubkey: recipient.publicKey,
      lamports: tooMuch,
    })
  );
  try {
    const badSig = await sendAndConfirmTransaction(connection, badTx, [sender]);
    console.log("UNEXPECTED: failing transfer went through:", badSig);
  } catch (err) {
    console.log("failing transfer refused, as expected. Error:");
    console.log(err.message);
    if (err.logs) console.log("logs:", err.logs.join("\n"));
  }

  const balEnd = await connection.getBalance(sender.publicKey);
  console.log("sender balance at end:", balEnd / LAMPORTS_PER_SOL, "SOL");
  console.log("DONE");
}

main().catch((e) => {
  console.error("SCRIPT ERROR:", e);
  process.exit(1);
});
