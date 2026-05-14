"use client";

import Link from "next/link";
import CreateAuctionForm from "@/components/CreateAuctionForm";

export default function CrearPage() {
  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Nueva subasta</h1>
        <p className="text-sm text-slate-600">
          Crea una subasta on-chain y luego publícala desde el listado principal.
        </p>
      </div>

      <CreateAuctionForm />

      <Link href="/" className="inline-flex text-sm text-indigo-700 hover:text-indigo-900">
        Volver al listado
      </Link>
    </section>
  );
}
