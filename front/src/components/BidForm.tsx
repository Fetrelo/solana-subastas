"use client";

import { FormEvent, useState } from "react";
import { BN } from "@coral-xyz/anchor";
import { useConnection } from "@solana/wallet-adapter-react";
import { getProgram } from "@/lib/anchor";
import {
  getLowBalanceHint,
  resolveUserFacingTxError,
  showTxAlert,
} from "@/lib/txErrors";
import { useWalletAsAnchorWallet } from "./WalletContextProvider";

type Props = {
  subastaId: number;
  onBidCreated?: () => Promise<void> | void;
};

export default function BidForm({ subastaId, onBidCreated }: Props) {
  const wallet = useWalletAsAnchorWallet();
  const { connection } = useConnection();

  const [importe, setImporte] = useState(0);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!wallet) {
      setMessage("Conecta una wallet para pujar.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");
      const program = getProgram(connection, wallet);
      const balanceHint = await getLowBalanceHint(connection, wallet.publicKey);
      if (balanceHint) {
        setMessage(balanceHint);
        return;
      }

      const idPuja = new BN(Date.now());
      const ts = new BN(Math.floor(Date.now() / 1000));

      await program.methods
        .crearPuja(new BN(subastaId), idPuja, new BN(importe), ts)
        .accounts({
          user: wallet.publicKey,
        })
        .rpc();

      setMessage("Puja registrada.");
      setImporte(0);
      if (onBidCreated) await onBidCreated();
    } catch (error) {
      console.error(error);
      const { message, logs } = await resolveUserFacingTxError({
        error,
        connection,
        wallet: wallet.publicKey,
        fallbackMessage: "No se pudo crear la puja.",
      });
      if (logs.length) console.error("Transaction logs:", logs);
      setMessage(message);
      showTxAlert(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-lg border border-slate-200 p-4">
      <h3 className="text-sm font-semibold text-slate-900">Crear puja</h3>
      <input
        type="number"
        min={1}
        required
        value={importe}
        onChange={(e) => setImporte(Number(e.target.value))}
        className="w-full rounded-lg border border-slate-300 px-3 py-2"
      />
      <button
        disabled={loading}
        type="submit"
        className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {loading ? "Enviando..." : "Pujar"}
      </button>
      {message ? <p className="text-xs text-slate-700">{message}</p> : null}
    </form>
  );
}
