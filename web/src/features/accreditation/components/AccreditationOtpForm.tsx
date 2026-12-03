"use client";

import { FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { sendAccreditationOtp, verifyAccreditationOtp } from "../api";

export function AccreditationOtpForm({
  email,
  onActivated,
}: {
  email: string;
  onActivated: () => void;
}) {
  const [otp, setOtp] = useState("");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  async function handleSend() {
    setSending(true);
    setError(null);
    setMessage(null);
    try {
      const res = await sendAccreditationOtp();
      if (res.alreadyActive) {
        onActivated();
        return;
      }
      setMessage(`We sent a 6-digit verification code to ${res.email}.`);
      setCooldown(30);
    } catch (err) {
      setError((err as Error)?.message || "Could not send verification code.");
    } finally {
      setSending(false);
    }
  }

  async function handleVerify(e: FormEvent) {
    e.preventDefault();
    const code = otp.trim();
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code sent to your email.");
      return;
    }
    setVerifying(true);
    setError(null);
    try {
      await verifyAccreditationOtp(code);
      onActivated();
    } catch (err) {
      setError((err as Error)?.message || "The verification code is invalid or expired.");
    } finally {
      setVerifying(false);
    }
  }

  return (
    <section className="rounded-2xl border border-agrivive-border bg-white p-5 space-y-4">
      <div>
        <h2 className="font-heading text-base font-bold text-neutral-900">
          Verify Your Email With a 6-Digit Code
        </h2>
        <p className="mt-1 text-sm text-neutral-600">
          Document review is currently turned off. Verify {email} with an email OTP code to activate your account.
        </p>
      </div>

      {message ? (
        <p role="status" className="rounded-xl border border-[#B6DCA2] bg-[#EAF7E2] px-3.5 py-2 text-xs font-semibold text-[#2F6819]">
          {message}
        </p>
      ) : null}

      {error ? (
        <p role="alert" className="rounded-xl border border-[#F5B5B5] bg-[#FDE8E8]/60 px-3.5 py-2 text-xs font-semibold text-[#991B1B]">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          type="button"
          variant="outline"
          disabled={sending || cooldown > 0}
          onClick={() => void handleSend()}
          className="min-h-11 rounded-xl px-4 text-xs font-semibold"
        >
          {sending
            ? "Sending code..."
            : cooldown > 0
              ? `Resend code (${cooldown}s)`
              : "Send 6-Digit Code"}
        </Button>
      </div>

      <form onSubmit={handleVerify} className="space-y-3 border-t border-agrivive-border pt-4">
        <div>
          <label htmlFor="acc-otp-input" className="block text-xs font-semibold text-neutral-800">
            6-digit verification code
          </label>
          <input
            id="acc-otp-input"
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="000000"
            className="mt-1.5 h-11 w-full rounded-xl border border-agrivive-border px-3.5 text-sm tracking-widest text-neutral-900"
          />
        </div>

        <Button
          type="submit"
          disabled={verifying || otp.length < 6}
          className="min-h-12 w-full rounded-xl bg-agrivive-primary text-sm font-semibold text-white hover:bg-agrivive-primaryPressed"
        >
          {verifying ? "Verifying..." : "Verify & Activate Account"}
        </Button>
      </form>
    </section>
  );
}
