"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useConnection } from "@solana/wallet-adapter-react";
import { PublicKey } from "@solana/web3.js";
import { BN } from "@coral-xyz/anchor";
import BidForm from "@/components/BidForm";
import AuctionActions from "@/components/AuctionActions";
import { formatEstado, getProgram } from "@/lib/anchor";
import { subastaPda } from "@/lib/pdas";
import { useWalletAsAnchorWallet } from "@/components/WalletContextProvider";

type PujaUi = {
  id: number;
  importePuja: number;
  ts: number;
  pk: string;
};

type SubastaUi = {
  pubkey: PublicKey;
  id: number;
  nombre: string;
  descripcion: string;
  estado: number;
  creador: string;
  ganador: string;
  fechaInicio: number;
  fechaFin: number;
  importeMinimo: number;
  importeGanador: number;
};

export default function SubastaDetallePage() {
  const params = useParams<{ id: string }>();
  const wallet = useWalletAsAnchorWallet();
  const { connection } = useConnection();
  const auctionId = useMemo(() => {
    const parsed = Number(params.id);
    return Number.isFinite(parsed) ? parsed : null;
  }, [params.id]);
  const [subasta, setSubasta] = useState<SubastaUi | null>(null);
  const [pujas, setPujas] = useState<PujaUi[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const canManage = useMemo(() => {
    if (!wallet || !subasta) return false;
    return wallet.publicKey.toBase58() === subasta.creador;
  }, [subasta, wallet]);

  const loadData = useCallback(async () => {
    if (!wallet || auctionId === null) return;
    try {
      setLoading(true);
      setError("");

      const program = getProgram(connection, wallet);
      const [subastaPk] = subastaPda(new BN(auctionId));
      const fetched = await program.account.subasta.fetch(subastaPk);

      const pujaRows = await program.account.puja.all([
        { memcmp: { offset: 16, bytes: subastaPk.toBase58() } },
      ]);

      setSubasta({
        pubkey: subastaPk,
        id: fetched.id.toNumber(),
        nombre: fetched.nombre,
        descripcion: fetched.descripcion,
        estado: fetched.estado.toNumber(),
        creador: fetched.creador.toBase58(),
        ganador: fetched.ganador.toBase58(),
        fechaInicio: fetched.fechaInicio.toNumber(),
        fechaFin: fetched.fechaFin.toNumber(),
        importeMinimo: fetched.importeMinimo.toNumber(),
        importeGanador: fetched.importeGanador.toNumber(),
      });

      setPujas(
        pujaRows
          .map((row) => ({
            id: row.account.id.toNumber(),
            importePuja: row.account.importePuja.toNumber(),
            ts: row.account.ts.toNumber(),
            pk: row.account.pk.toBase58(),
          }))
          .sort((a, b) => b.importePuja - a.importePuja)
      );
    } catch (err) {
      console.error(err);
      setError("No se pudo cargar la subasta.");
    } finally {
      setLoading(false);
    }
  }, [auctionId, connection, wallet]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  if (auctionId === null) {
    return <p className="text-sm text-red-700">ID de subasta invalido.</p>;
  }

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Detalle de subasta #{auctionId}</h1>
        <Link href="/" className="text-sm text-indigo-700 hover:text-indigo-900">
          Volver
        </Link>
      </div>

      {!wallet ? (
        <p className="text-sm text-slate-600">
          Conecta una wallet para consultar y operar en esta subasta.
        </p>
      ) : null}
      {loading ? <p className="text-sm text-slate-600">Cargando...</p> : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      {subasta ? (
        <article className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-xl font-semibold">{subasta.nombre}</h2>
          <p className="text-slate-700">{subasta.descripcion}</p>
          <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
            <p>Estado: {formatEstado(subasta.estado)}</p>
            <p>Importe minimo: {subasta.importeMinimo}</p>
            <p>Importe ganador: {subasta.importeGanador}</p>
            <p>Ganador actual: {subasta.ganador}</p>
          </div>
        </article>
      ) : null}

      {subasta && subasta.estado === 1 ? (
        <BidForm subastaId={subasta.id} onBidCreated={loadData} />
      ) : null}

      {subasta && canManage ? (
        <AuctionActions
          id={subasta.id}
          estado={subasta.estado}
          onActionDone={loadData}
        />
      ) : null}

      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-lg font-semibold">Pujas</h3>
        {!pujas.length ? (
          <p className="text-sm text-slate-600">Todavia no hay pujas para esta subasta.</p>
        ) : (
          <ul className="space-y-2">
            {pujas.map((puja) => (
              <li
                key={puja.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <span>ID {puja.id}</span>
                <span>{puja.importePuja}</span>
                <span className="font-mono text-xs">{puja.pk}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
