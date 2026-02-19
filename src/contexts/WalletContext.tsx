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
    peraWallet.disconnect();
    setAddress(null);
    setBalance(0);
  }, []);

  const connect = useCallback(async () => {
    try {
      const accounts = await peraWallet.connect();
      const acct = accounts[0];
      setAddress(acct);
      peraWallet.connector?.on("disconnect", handleDisconnect);
      toast.success("Wallet connected!", {
        description: `Connected as ${truncateAddress(acct)}`,
      });
    } catch (error: any) {
      if (error?.data?.type !== "CONNECT_MODAL_CLOSED") {
        console.error("Wallet connect error:", error);
        toast.error("Failed to connect wallet", {
          description: error?.message || "Please try again",
        });
      }
    }
  }, [handleDisconnect]);

  // Reconnect on mount
  useEffect(() => {
    peraWallet
      .reconnectSession()
      .then((accounts) => {
        if (accounts.length > 0) {
          setAddress(accounts[0]);
          peraWallet.connector?.on("disconnect", handleDisconnect);
        }
      })
      .catch(() => {
        // No previous session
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
