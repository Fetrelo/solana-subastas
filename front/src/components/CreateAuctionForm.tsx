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
  onCreated?: () => Promise<void> | void;
};

export default function CreateAuctionForm({ onCreated }: Props) {
  const wallet = useWalletAsAnchorWallet();
  const { connection } = useConnection();

  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [importeMinimo, setImporteMinimo] = useState(100);
  const [duracionMinutos, setDuracionMinutos] = useState(60);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string>("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!wallet) {
      setMessage("Conecta una wallet para crear subastas.");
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
      const id = new BN(Date.now());
      const now = Math.floor(Date.now() / 1000);
      const fechaInicio = new BN(now);
      const fechaFin = new BN(now + duracionMinutos * 60);

      await program.methods
        .crearSubasta(
          id,
          nombre,
          descripcion,
          new BN(importeMinimo),
          fechaInicio,
          fechaFin
        )
        .accounts({
          user: wallet.publicKey,
        })
        .rpc();

      setMessage("Subasta creada correctamente.");
      setNombre("");
      setDescripcion("");
      if (onCreated) await onCreated();
    } catch (error) {
      console.error(error);
      const { message, logs } = await resolveUserFacingTxError({
        error,
        connection,
        wallet: wallet.publicKey,
        fallbackMessage: "No se pudo crear la subasta.",
      });
      if (logs.length) console.error("Transaction logs:", logs);
      setMessage(message);
      showTxAlert(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <h2 className="text-lg font-semibold text-slate-900">Crear subasta</h2>

      <label className="block text-sm">
        <span className="mb-1 block text-slate-700">Nombre</span>
        <input
          required
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          maxLength={64}
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
        />
      </label>

      <label className="block text-sm">
        <span className="mb-1 block text-slate-700">Descripcion</span>
        <textarea
          required
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          maxLength={256}
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
        />
      </label>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1 block text-slate-700">Importe minimo</span>
          <input
            type="number"
            min={1}
            required
            value={importeMinimo}
            onChange={(e) => setImporteMinimo(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>

        <label className="block text-sm">
          <span className="mb-1 block text-slate-700">Duracion (minutos)</span>
          <input
            type="number"
            min={1}
            required
            value={duracionMinutos}
            onChange={(e) => setDuracionMinutos(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {loading ? "Creando..." : "Crear"}
      </button>

      {message ? <p className="text-sm text-slate-700">{message}</p> : null}
    </form>
  );
}
