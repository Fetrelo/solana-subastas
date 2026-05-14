import rawIdl from "./subastas-idl.json";
import type { Subastas } from "./types";

export const subastasIdl = rawIdl as Subastas;
export const SUBASTAS_PROGRAM_ID = subastasIdl.address;
