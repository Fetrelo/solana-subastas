"use client";

import { ReactNode, useMemo } from "react";
import { AnchorWallet } from "@solana/wallet-adapter-react";
import {
  ConnectionProvider,
  WalletProvider,
  useAnchorWallet,
} from "@solana/wallet-adapter-react";
import {
  WalletModalProvider,
} from "@solana/wallet-adapter-react-ui";
import { PhantomWalletAdapter } from "@solana/wallet-adapter-wallets";
import { clusterApiUrl } from "@solana/web3.js";
import "@solana/wallet-adapter-react-ui/styles.css";

const cluster = process.env.NEXT_PUBLIC_SOLANA_CLUSTER ?? "localnet";
const endpoint =
  cluster === "localnet"
    ? process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? "http://127.0.0.1:8899"
    : clusterApiUrl(cluster as "devnet" | "testnet" | "mainnet-beta");

export function WalletContextProvider({ children }: { children: ReactNode }) {
  const wallets = useMemo(() => [new PhantomWalletAdapter()], []);

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>{children}</WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}

export function useWalletAsAnchorWallet(): AnchorWallet | undefined {
  return useAnchorWallet() ?? undefined;
}
