import { BN } from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";
import { SUBASTAS_PROGRAM_ID } from "./idl";

const PROGRAM_ID = new PublicKey(SUBASTAS_PROGRAM_ID);

export function subastaPda(id: BN): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("subasta"), id.toArrayLike(Buffer, "le", 8)],
    PROGRAM_ID
  );
}

export function pujaPda(subasta: PublicKey, idPuja: BN): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [
      Buffer.from("puja"),
      subasta.toBuffer(),
      idPuja.toArrayLike(Buffer, "le", 8),
    ],
    PROGRAM_ID
  );
}
