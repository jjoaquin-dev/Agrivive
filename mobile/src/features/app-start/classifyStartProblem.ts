export type StartProblem =
  | { kind: "offline" }
  | { kind: "server" }
  | { kind: "web_only"; reason: string }
  | { kind: "paused"; reason: string; backIn: string | null }
  | { kind: "blocked"; reason: string; recoverable: boolean };

export function classifyStartProblem(status: number, message: string | null): StartProblem {
  if (status === 0 || status === 408) return { kind: "offline" };
  if (status === 403) {
    const reason = message || "Your account is blocked. Please restore your account to continue.";
    if (/administrator accounts|website only|agrivive website/i.test(reason)) {
      return { kind: "web_only", reason };
    }
    const backIn =
      /(?:come back|suspension ends) in (.+?)\.?$/i.exec(reason)?.[1] ?? null;
    if (backIn) {
      return { kind: "paused", reason, backIn };
    }
    const recoverable = /restore your account/i.test(reason);
    return { kind: "blocked", reason, recoverable };
  }
  return { kind: "server" };
}
