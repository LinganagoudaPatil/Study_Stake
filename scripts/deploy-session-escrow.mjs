import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import algosdk from "algosdk";
console.log("RUNNING NEW DEPLOY SCRIPT");


const ALGOD_SERVER = "http://localhost";
const ALGOD_PORT = 4001;
const ALGOD_TOKEN = "a".repeat(64);


const ADMIN_MNEMONIC = process.env.ADMIN_MNEMONIC;
const HOST_ADDRESS = process.env.HOST_ADDRESS;
const STAKE_AMT_MICROALGOS = process.env.STAKE_AMT_MICROALGOS;
const END_ROUND = process.env.END_ROUND;

if (!ADMIN_MNEMONIC) throw new Error("Missing env ADMIN_MNEMONIC");
if (!HOST_ADDRESS) throw new Error("Missing env HOST_ADDRESS");
if (!STAKE_AMT_MICROALGOS) throw new Error("Missing env STAKE_AMT_MICROALGOS");
if (!END_ROUND) throw new Error("Missing env END_ROUND");


const approvalPath = path.resolve(
  "contracts/artifacts/study_session_escrow_approval.teal"
);

const clearPath = path.resolve(
  "contracts/artifacts/study_session_escrow_clear.teal"
);


const approvalTeal = fs.readFileSync(approvalPath, "utf8");
const clearTeal = fs.readFileSync(clearPath, "utf8");

const algod = new algosdk.Algodv2(ALGOD_TOKEN, ALGOD_SERVER, ALGOD_PORT);

function u64(n) {
  return algosdk.encodeUint64(BigInt(n));
}

async function compileProgram(tealSource) {
  const compiled = await algod.compile(tealSource).do();
  return new Uint8Array(Buffer.from(compiled.result, "base64"));
}

async function waitForConfirmation(txId, timeoutRounds = 8) {
  return await algosdk.waitForConfirmation(algod, txId, timeoutRounds);
}

async function main() {
  const admin = algosdk.mnemonicToSecretKey(ADMIN_MNEMONIC);

  const approval = await compileProgram(approvalTeal);
  const clear = await compileProgram(clearTeal);

  const sp = await algod.getTransactionParams().do();

  console.log("HOST_ADDRESS:", HOST_ADDRESS);
  console.log("TYPE:", typeof HOST_ADDRESS);

  const appArgs = [
    algosdk.decodeAddress(admin.addr.toString()).publicKey,
    algosdk.decodeAddress(String(HOST_ADDRESS)).publicKey,
    u64(STAKE_AMT_MICROALGOS),
    u64(END_ROUND),
  ];
  

  // Global: 10 uint + 2 bytes
  // Local: 3 uint + 0 bytes
  const globalSchema = { numUint: 10, numByteSlice: 2 };
  const localSchema = { numUint: 3, numByteSlice: 0 };

  const txn = algosdk.makeApplicationCreateTxnFromObject({
    sender: admin.addr,
    suggestedParams: sp,
    onComplete: algosdk.OnApplicationComplete.NoOpOC,
    approvalProgram: approval,
    clearProgram: clear,
    numGlobalInts: globalSchema.numUint,
    numGlobalByteSlices: globalSchema.numByteSlice,
    numLocalInts: localSchema.numUint,
    numLocalByteSlices: localSchema.numByteSlice,
    appArgs,
  });

  const signed = txn.signTxn(admin.sk);
  const response = await algod.sendRawTransaction(signed).do();
const txId = response.txid;
console.log("Transaction sent:", txId);

const conf = await algosdk.waitForConfirmation(algod, txId, 10);

const appId = conf.applicationIndex;

  const appAddress = algosdk.getApplicationAddress(appId);

  console.log(
    JSON.stringify(
      {
        txId,
        appId: Number(appId),   // 🔥 FIX
        appAddress,
        admin: admin.addr.toString(),
        host: HOST_ADDRESS
      },
      null,
      2
    )
  );
  
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

