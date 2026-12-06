import { transferAttempt, type TransferAttempt } from "./transfer-contract";

export const retryWindowMs = 23 * 60 * 60 * 1000;

export function readTransferAttempt(storage: Storage, userId: string): TransferAttempt | null {
  const saved = storage.getItem(`openpay:transfer-attempt:${userId}`);
  return saved === null ? null : transferAttempt.parse(JSON.parse(saved));
}

export function saveTransferAttempt(storage: Storage, userId: string, attempt: TransferAttempt | null) {
  const key = `openpay:transfer-attempt:${userId}`;
  if (attempt) storage.setItem(key, JSON.stringify(attempt));
  else storage.removeItem(key);
}
