"use client";

import Link from "next/link";
import { FormEvent, Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { AuthShell } from "@/src/features/auth/components/AuthShell";
import { PasswordInput } from "@/src/features/auth/components/PasswordInput";
import { PasswordChecklist } from "@/src/features/auth/components/PasswordChecklist";
import { validatePassword } from "@/src/features/auth/validation";
import { authClient } from "@/src/lib/auth-client";

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams?.get("token") ?? "";
  const urlError = searchParams?.get("error") ?? "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(
    urlError === "INVALID_TOKEN" ? "This password reset link is invalid or has expired." : null,
  );

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token) {
      setError("Missing password reset token. Open the link from your email again.");
      return;
    }
    const pwErr = validatePassword(password);
    if (pwErr) {
      setError(pwErr);
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await authClient.resetPassword({ newPassword: password, token });
      if (res.error) {
        setError(res.error.message || "This reset link is invalid or has expired.");
        return;
      }
      setDone(true);
      setTimeout(() => router.replace("/login"), 1600);
    } catch {
      setError("Could not update your password. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Set a new password"
      description="Choose a strong password for your Agrivive account."
      footer={
        <Link href="/login" className="font-semibold text-agrivive-primary hover:underline">
          Back to sign in
        </Link>
      }
    >
      {error ? (
        <Alert variant="destructive" className="mt-2">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {done ? (
        <Alert className="mt-2 border-agrivive-primary/30 bg-agrivive-primary/10 text-agrivive-primary">
          <AlertDescription>Password updated. Redirecting to sign in...</AlertDescription>
        </Alert>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <PasswordInput
            id="reset-new-password"
            label="New password"
            autoComplete="new-password"
            placeholder="Create new password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <PasswordInput
            id="reset-confirm-password"
            label="Confirm new password"
            autoComplete="new-password"
            placeholder="Re-enter new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          <PasswordChecklist password={password} confirmPassword={confirmPassword} />

          <Button
            type="submit"
            disabled={loading || !token}
            className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-agrivive-primary text-sm font-semibold text-white hover:bg-agrivive-primaryPressed"
          >
            {loading ? <Spinner data-icon="inline-start" /> : null}
            <span>{loading ? "Saving password..." : "Save New Password"}</span>
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordContent />
    </Suspense>
  );
}
