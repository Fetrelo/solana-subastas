"use client";

import { useCallback, useEffect, useState } from "react";
import { useConnection } from "@solana/wallet-adapter-react";
import AuctionCard from "@/components/AuctionCard";
import { useWalletAsAnchorWallet } from "@/components/WalletContextProvider";
import { getProgram } from "@/lib/anchor";
import { PublicKey } from "@solana/web3.js";

type SubastaUi = {
  pubkey: PublicKey;
  id: number;
  nombre: string;
  descripcion: string;
  estado: number;
  importeGanador: number;
};

export default function Home() {
  const wallet = useWalletAsAnchorWallet();
  const { connection } = useConnection();
  const [subastas, setSubastas] = useState<SubastaUi[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadSubastas = useCallback(async () => {
    if (!wallet) {
      setSubastas([]);
      return;
    }

    try {
      setLoading(true);
      setError("");
      const program = getProgram(connection, wallet);
      const rows = await program.account.subasta.all();
      const mapped = rows
        .map((row) => ({
          pubkey: row.publicKey,
          id: row.account.id.toNumber(),
          nombre: row.account.nombre,
          descripcion: row.account.descripcion,
          estado: row.account.estado.toNumber(),
          importeGanador: row.account.importeGanador.toNumber(),
        }))
        .sort((a, b) => b.id - a.id);
      setSubastas(mapped);
    } catch (err) {
      console.error(err);
      setError("No se pudieron cargar subastas.");
    } finally {
      setLoading(false);
    }
  }, [connection, wallet]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadSubastas();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadSubastas]);

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Listado de subastas</h1>
        <button
          onClick={() => void loadSubastas()}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          Refrescar
        </button>
      </div>

      {loading ? <p className="text-sm text-slate-600">Cargando...</p> : null}
      {!wallet ? (
        <p className="text-sm text-slate-600">Conecta una wallet para cargar las subastas.</p>
      ) : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {subastas.map((subasta) => (
          <AuctionCard
            key={subasta.pubkey.toBase58()}
            id={subasta.id}
            nombre={subasta.nombre}
            descripcion={subasta.descripcion}
            estado={subasta.estado}
            importeGanador={subasta.importeGanador}
          />
        ))}
      </div>

      {!loading && !subastas.length ? (
        <p className="text-sm text-slate-600">Aun no hay subastas creadas.</p>
      ) : null}
    </section>
  );
}
