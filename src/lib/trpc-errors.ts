import { TRPCClientError } from "@trpc/client";
import { toast } from "@/lib/toast";

// Maps a caught tRPC (or plain network) error to a short user-facing
// message. tRPC errors carry the server's error.code on `.data.code` (see
// @trpc/client's TRPCClientError) — UNAUTHORIZED/NOT_FOUND get their own
// copy, everything else falls back to the server's message or a generic one.
export function getErrorMessage(err: unknown, fallback = "Something went wrong"): string {
  if (err instanceof TRPCClientError) {
    const code = err.data?.code as string | undefined;
    if (code === "UNAUTHORIZED") return "Your session has expired — please sign in again.";
    if (code === "NOT_FOUND") return "That item couldn't be found.";
    if (code === "FORBIDDEN") return "You don't have permission to do that.";
    return err.message || fallback;
  }
  if (err instanceof TypeError) return "Network error — check your connection and try again.";
  if (err instanceof Error) return err.message || fallback;
  return fallback;
}

// Convenience wrapper for the common case: show the mapped message as an
// error toast (src/lib/toast.ts) and return it, so a caller can still log it
// or check it if needed.
export function toastError(err: unknown, fallback = "Something went wrong"): string {
  const message = getErrorMessage(err, fallback);
  toast.error(message);
  return message;
}
