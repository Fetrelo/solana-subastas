import { AnchorError } from "@coral-xyz/anchor";
import {
  Connection,
  LAMPORTS_PER_SOL,
  PublicKey,
  SendTransactionError,
} from "@solana/web3.js";

const DEBIT_WITHOUT_CREDIT =
  "Attempt to debit an account but found no record of a prior credit";

const DEFAULT_MIN_LAMPORTS = 2_000_000; // ~0.002 SOL, enough for basic local tx + rent.

export async function getLowBalanceHint(
  connection: Connection,
  wallet: PublicKey,
  minLamports = DEFAULT_MIN_LAMPORTS
): Promise<string | null> {
  const balance = await connection.getBalance(wallet, "confirmed");
  if (balance >= minLamports) return null;

  const balanceSol = (balance / LAMPORTS_PER_SOL).toFixed(6);
  const minSol = (minLamports / LAMPORTS_PER_SOL).toFixed(6);

  return `Saldo insuficiente (${balanceSol} SOL). Recarga la wallet en esta misma red (min sugerido: ${minSol} SOL). Si usas localnet, corre: solana airdrop 2 ${wallet.toBase58()} --url http://127.0.0.1:8899`;
}

export async function extractTxErrorDetails(
  error: unknown,
  connection: Connection
): Promise<{ message: string; logs: string[] }> {
  const message = error instanceof Error ? error.message : String(error);
  if (!(error instanceof SendTransactionError)) {
    return { message, logs: [] };
  }

  try {
    const logs = await error.getLogs(connection);
    return { message, logs };
  } catch {
    return { message, logs: [] };
  }
}

export function isDebitWithoutCreditError(
  message: string,
  logs: string[]
): boolean {
  if (message.includes(DEBIT_WITHOUT_CREDIT)) return true;
  return logs.some((log) => log.includes(DEBIT_WITHOUT_CREDIT));
}

function parseAnchorErrorMessage(rawMessage: string): string | null {
  const match = rawMessage.match(/Error Message:\s*(.+?)(?:\.\s|$)/);
  if (!match?.[1]) return null;
  return match[1].trim();
}

export async function resolveUserFacingTxError(args: {
  error: unknown;
  connection: Connection;
  wallet: PublicKey;
  fallbackMessage: string;
}): Promise<{ message: string; logs: string[] }> {
  const { error, connection, wallet, fallbackMessage } = args;
  const { message, logs } = await extractTxErrorDetails(error, connection);

  if (isDebitWithoutCreditError(message, logs)) {
    return {
      message: `Tu wallet no tiene SOL disponible en esta red. Fondeala y vuelve a intentar. Direccion: ${wallet.toBase58()}`,
      logs,
    };
  }

  if (error instanceof AnchorError && error.error?.errorMessage) {
    return { message: error.error.errorMessage, logs };
  }

  const parsedAnchorMessage = parseAnchorErrorMessage(message);
  if (parsedAnchorMessage) {
    return { message: parsedAnchorMessage, logs };
  }

  return { message: fallbackMessage, logs };
}

export function showTxAlert(message: string): void {
  if (typeof window !== "undefined") {
    window.alert(message);
  }
}
