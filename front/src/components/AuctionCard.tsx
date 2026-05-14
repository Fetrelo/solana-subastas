import Link from "next/link";
import { formatEstado } from "@/lib/anchor";

type Props = {
  id: number;
  nombre: string;
  descripcion: string;
  estado: number;
  importeGanador: number;
};

export default function AuctionCard({
  id,
  nombre,
  descripcion,
  estado,
  importeGanador,
}: Props) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-slate-900">{nombre}</h3>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
          {formatEstado(estado)}
        </span>
      </div>
      <p className="mb-4 line-clamp-2 text-sm text-slate-600">{descripcion}</p>
      <div className="mb-4 text-sm text-slate-700">
        Mejor puja: <strong>{importeGanador}</strong>
      </div>
      <Link
        href={`/subasta/${id}`}
        className="inline-flex rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700"
      >
        Ver detalle
      </Link>
    </article>
  );
}
