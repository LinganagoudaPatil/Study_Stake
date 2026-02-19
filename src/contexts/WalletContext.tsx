import { createContext, useContext, useState, ReactNode } from "react";
import { User } from "@/types/studystake";
import { mockUser } from "@/data/mockData";

interface WalletContextType {
  connected: boolean;
  user: User | null;
  connect: () => void;
  disconnect: () => void;
}

const WalletContext = createContext<WalletContextType>({
  connected: false,
  user: null,
  connect: () => {},
  disconnect: () => {},
});

export const useWallet = () => useContext(WalletContext);

export const WalletProvider = ({ children }: { children: ReactNode }) => {
  const [connected, setConnected] = useState(false);

  const connect = () => {
    setConnected(true);
  };

  const disconnect = () => {
    setConnected(false);
  };

  return (
    <WalletContext.Provider
      value={{
        connected,
        user: connected ? mockUser : null,
        connect,
        disconnect,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};
