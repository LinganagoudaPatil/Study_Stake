import algosdk from "algosdk";

// Algorand TestNet node (free public endpoint)
const ALGOD_SERVER = "https://testnet-api.algonode.cloud";
const ALGOD_PORT = 443;
const ALGOD_TOKEN = "";

// Indexer for querying account info
const INDEXER_SERVER = "https://testnet-idx.algonode.cloud";
const INDEXER_PORT = 443;

export const algodClient = new algosdk.Algodv2(ALGOD_TOKEN, ALGOD_SERVER, ALGOD_PORT);
export const indexerClient = new algosdk.Indexer(ALGOD_TOKEN, INDEXER_SERVER, INDEXER_PORT);

// Convert microAlgos to ALGO
export const microAlgosToAlgo = (microAlgos: number): number => {
  return microAlgos / 1_000_000;
};

// Convert ALGO to microAlgos
export const algoToMicroAlgos = (algo: number): number => {
  return Math.floor(algo * 1_000_000);
};

// Get account balance
export const getAccountBalance = async (address: string): Promise<number> => {
  try {
    const accountInfo = await algodClient.accountInformation(address).do();
    return microAlgosToAlgo(Number(accountInfo.amount));
  } catch (error) {
    console.error("Failed to fetch account balance:", error);
    return 0;
  }
};

// Truncate wallet address for display
export const truncateAddress = (address: string): string => {
  if (address.length <= 12) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
};

// Create a payment transaction (for staking)
export const createPaymentTxn = async (
  from: string,
  to: string,
  amountInAlgo: number,
  note?: string
): Promise<algosdk.Transaction> => {
  const suggestedParams = await algodClient.getTransactionParams().do();
  
  const txn = algosdk.makePaymentTxnWithSuggestedParamsFromObject({
    sender: from,
    receiver: to,
    amount: algoToMicroAlgos(amountInAlgo),
    note: note ? new Uint8Array(Buffer.from(note)) : undefined,
    suggestedParams,
  });

  return txn;
};

// Wait for transaction confirmation
export const waitForConfirmation = async (txId: string): Promise<void> => {
  await algosdk.waitForConfirmation(algodClient, txId, 4);
};
