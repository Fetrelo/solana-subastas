"use client";

import { useState } from "react";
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
  id: number;
  estado: number;
  onActionDone?: () => Promise<void> | void;
};

export default function AuctionActions({
  id,
  estado,
  onActionDone,
}: Props) {
  const wallet = useWalletAsAnchorWallet();
  const { connection } = useConnection();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  if (!wallet) return null;

  const callAction = async (action: "iniciar" | "finalizar") => {
    try {
      setLoading(true);
      setMessage("");
      const program = getProgram(connection, wallet);
      const balanceHint = await getLowBalanceHint(connection, wallet.publicKey);
      if (balanceHint) {
        setMessage(balanceHint);
        return;
      }

      if (action === "iniciar") {
        await program.methods
          .iniciarSubasta(new BN(id))
          .accounts({
            creador: wallet.publicKey,
          })
          .rpc();
        setMessage("Subasta iniciada.");
      } else {
        await program.methods
          .finalizarSubasta(new BN(id), new BN(Math.floor(Date.now() / 1000)))
          .accounts({
            creador: wallet.publicKey,
          })
          .rpc();
        setMessage("Subasta finalizada.");
      }

      if (onActionDone) await onActionDone();
    } catch (error) {
      console.error(error);
      const { message, logs } = await resolveUserFacingTxError({
        error,
        connection,
        wallet: wallet.publicKey,
        fallbackMessage: "No se pudo ejecutar la accion.",
      });
      if (logs.length) console.error("Transaction logs:", logs);
      setMessage(message);
      showTxAlert(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="space-y-3 rounded-lg border border-slate-200 p-4">
      <h3 className="text-sm font-semibold text-slate-900">Acciones del creador</h3>
      <div className="flex gap-2">
        {estado === 0 ? (
          <button
            disabled={loading}
            onClick={() => callAction("iniciar")}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            Iniciar
          </button>
        ) : null}

        {estado === 1 ? (
          <button
            disabled={loading}
            onClick={() => callAction("finalizar")}
            className="rounded-lg bg-amber-600 px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            Finalizar
          </button>
        ) : null}
      </div>
      {message ? <p className="text-xs text-slate-700">{message}</p> : null}
    </section>
  );
}
