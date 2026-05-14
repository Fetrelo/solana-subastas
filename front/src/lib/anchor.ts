"use client";

import { AnchorProvider, Program } from "@coral-xyz/anchor";
import type { AnchorWallet } from "@solana/wallet-adapter-react";
import { Connection } from "@solana/web3.js";
import { subastasIdl } from "./idl";
import type { Subastas } from "./types";

export function getProgram(connection: Connection, wallet: AnchorWallet) {
  const provider = new AnchorProvider(connection, wallet, {
    commitment: "confirmed",
  });

  return new Program<Subastas>(subastasIdl, provider);
}

export function formatEstado(estado: number): string {
  if (estado === 0) return "Creada";
  if (estado === 1) return "Iniciada";
  if (estado === 2) return "Finalizada";
  return "Desconocido";
}
