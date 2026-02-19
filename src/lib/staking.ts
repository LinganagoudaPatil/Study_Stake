import { PeraWalletConnect } from "@perawallet/connect";
import { createPaymentTxn, waitForConfirmation, algodClient } from "@/lib/algorand";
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
