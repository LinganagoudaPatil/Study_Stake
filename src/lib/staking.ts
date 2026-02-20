import algosdk from "algosdk";
import { PeraWalletConnect } from "@perawallet/connect";
import { createPaymentTxn, waitForConfirmation, algodClient, algoToMicroAlgos } from "@/lib/algorand";
import { toast } from "sonner";

// Escrow address - in production this would be a smart contract address
// For demo, we use a known TestNet address. Replace with your own escrow/contract.
const ESCROW_ADDRESS = "HZ57J3K46JIJXILONBBZOHX6BKPXEM2VVXNRFSUED6DKFD5ZD24PMJ3MVA";

export interface StakeResult {
  success: boolean;
  txId?: string;
  error?: string;
}

/**
 * Stake ALGO by sending a payment transaction to the escrow address.
 * The transaction is signed via Pera Wallet.
 */
export const stakeAlgo = async (
  peraWallet: PeraWalletConnect,
  senderAddress: string,
  amountInAlgo: number,
  sessionId: string
): Promise<StakeResult> => {
  try {
    const note = `StudyStake:stake:${sessionId}`;
    const txn = await createPaymentTxn(senderAddress, ESCROW_ADDRESS, amountInAlgo, note);

    // Sign with Pera Wallet
    const singleTxnGroup = [{ txn, signers: [senderAddress] }];
    const signedTxns = await peraWallet.signTransaction([singleTxnGroup]);

    // Submit to network
    const { txid } = await algodClient.sendRawTransaction(signedTxns).do();

    // Wait for confirmation
    await waitForConfirmation(txid);

    toast.success("Stake submitted!", {
      description: `${amountInAlgo} ALGO staked. TxID: ${txid.slice(0, 8)}...`,
    });

    return { success: true, txId: txid };
  } catch (error: any) {
    const message = error?.message || "Transaction failed";
    
    // User rejected
    if (message.includes("rejected") || message.includes("cancelled")) {
      toast.info("Transaction cancelled by user");
      return { success: false, error: "User cancelled" };
    }

    toast.error("Staking failed", { description: message });
    return { success: false, error: message };
  }
};

/**
 * Refund ALGO from escrow back to participant.
 * In production, this would be triggered by a smart contract.
 * For demo purposes, this simulates the refund flow.
 */
export const simulateRefund = async (
  recipientAddress: string,
  amountInAlgo: number,
  sessionId: string
): Promise<void> => {
  toast.info("Refund initiated (simulated)", {
    description: `${amountInAlgo} ALGO would be refunded to ${recipientAddress.slice(0, 8)}... from session ${sessionId}`,
  });
};

export interface DistributePayment {
  toAddress: string;
  amountInAlgo: number;
}

/**
 * Distribute ALGO from host to attendees: each attendee gets stake + share of missed stakes.
 * Host signs one group payment (up to 16 recipients). Used after session is completed.
 */
export const distributeToAttendees = async (
  peraWallet: PeraWalletConnect,
  hostAddress: string,
  payments: DistributePayment[],
  sessionId: string
): Promise<StakeResult> => {
  if (payments.length === 0) {
    return { success: false, error: "No payments to send" };
  }
  if (payments.length > 16) {
    return { success: false, error: "Max 16 recipients per group. Split the distribution." };
  }
  try {
    const suggestedParams = await algodClient.getTransactionParams().do();
    const note = new TextEncoder().encode(`StudyStake:distribute:${sessionId}`);

    const txns = await Promise.all(
      payments.map(({ toAddress, amountInAlgo }) =>
        algosdk.makePaymentTxnWithSuggestedParamsFromObject({
          sender: hostAddress,
          receiver: toAddress,
          amount: algoToMicroAlgos(amountInAlgo),
          note,
          suggestedParams,
        })
      )
    );

    algosdk.assignGroupID(txns);
    const group = txns.map((txn) => ({ txn, signers: [hostAddress] }));
    const signedTxns = await peraWallet.signTransaction([group]);
    const { txid } = await algodClient.sendRawTransaction(signedTxns).do();
    await waitForConfirmation(txid);

    toast.success("Distribution sent!", {
      description: `${payments.length} payment(s). TxID: ${txid.slice(0, 8)}...`,
    });
    return { success: true, txId: txid };
  } catch (error: any) {
    const message = error?.message || "Distribution failed";
    if (message.includes("rejected") || message.includes("cancelled")) {
      toast.info("Transaction cancelled by user");
      return { success: false, error: "User cancelled" };
    }
    toast.error("Distribution failed", { description: message });
    return { success: false, error: message };
  }
};
