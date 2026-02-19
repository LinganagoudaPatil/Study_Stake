import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import { PeraWalletConnect } from "@perawallet/connect";
import { getAccountBalance, truncateAddress } from "@/lib/algorand";
import { toast } from "sonner";

interface WalletContextType {
  connected: boolean;
  address: string | null;
  displayAddress: string;
  balance: number;
  peraWallet: PeraWalletConnect;
  connect: () => Promise<void>;
  disconnect: () => void;
  refreshBalance: () => Promise<void>;
}

const peraWallet = new PeraWalletConnect({
  shouldShowSignTxnToast: false,
});

const WalletContext = createContext<WalletContextType>({
  connected: false,
  address: null,
  displayAddress: "",
  balance: 0,
  peraWallet,
  connect: async () => {},
  disconnect: () => {},
  refreshBalance: async () => {},
});

export const useWallet = () => useContext(WalletContext);

export const WalletProvider = ({ children }: { children: ReactNode }) => {
  const [address, setAddress] = useState<string | null>(null);
  const [balance, setBalance] = useState(0);

  const connected = !!address;
  const displayAddress = address ? truncateAddress(address) : "";

  const refreshBalance = useCallback(async () => {
    if (address) {
      const bal = await getAccountBalance(address);
      setBalance(bal);
    }
  }, [address]);

  const handleDisconnect = useCallback(() => {
    try {
      peraWallet.disconnect();
    } catch {
      // Already disconnected
    }
    setAddress(null);
    setBalance(0);
  }, []);

  const connect = useCallback(async () => {
    try {
      // Disconnect any existing session first to avoid "Session currently connected"
      try {
        await peraWallet.disconnect();
      } catch {
        // No existing session, that's fine
      }

      const accounts = await peraWallet.connect();
      const acct = accounts?.[0];
      if (!acct) {
        toast.error("No account returned from wallet");
        return;
      }
      setAddress(acct);
      peraWallet.connector?.on("disconnect", handleDisconnect);
      toast.success("Wallet connected!", {
        description: `Connected as ${truncateAddress(acct)}`,
      });
    } catch (error: any) {
      if (
        error?.data?.type === "CONNECT_MODAL_CLOSED" ||
        error?.data?.type === "CONNECT_CANCELLED"
      ) {
        return; // User closed modal, not an error
      }
      console.error("Wallet connect error:", error);
      toast.error("Failed to connect wallet", {
        description: error?.message || "Please try again",
      });
    }
  }, [handleDisconnect]);

  // Reconnect on mount
  useEffect(() => {
    peraWallet
      .reconnectSession()
      .then((accounts) => {
        if (accounts && accounts.length > 0) {
          setAddress(accounts[0]);
          peraWallet.connector?.on("disconnect", handleDisconnect);
        }
      })
      .catch(() => {
        // No previous session — clear any stale state
        try { peraWallet.disconnect(); } catch { /* noop */ }
      });
  }, [handleDisconnect]);

  // Refresh balance when address changes
  useEffect(() => {
    if (address) {
      refreshBalance();
    }
  }, [address, refreshBalance]);

  return (
    <WalletContext.Provider
      value={{
        connected,
        address,
        displayAddress,
        balance,
        peraWallet,
        connect,
        disconnect: handleDisconnect,
        refreshBalance,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};
