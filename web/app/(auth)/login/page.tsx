"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogIn, Mail, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { AuthAlerts } from "@/src/features/auth/components/AuthAlerts";
import { AuthInput } from "@/src/features/auth/components/AuthInput";
import { AuthShell } from "@/src/features/auth/components/AuthShell";
import { PasswordInput } from "@/src/features/auth/components/PasswordInput";
import { GoogleSignInButton } from "@/src/features/auth/components/GoogleSignInButton";
import { LoginTwoFactorSection } from "@/src/features/auth/components/LoginTwoFactorSection";
import { LoginRememberRow } from "@/src/features/auth/components/LoginRememberRow";
import { validateEmail, validatePassword, type AuthErrors } from "@/src/features/auth/validation";
import { DEFAULT_BUYER_DESTINATION, getNextPathFromLocation, withNextPath } from "@/src/lib/navigation";
import { authClient } from "@/src/lib/auth-client";
import { recaptchaHeaders } from "@/src/lib/recaptcha";

function pickDestination(
  user: { role?: string[]; accountStatus?: string } | undefined,
  nextPath: string,
) {
  const roles = user?.role ?? [];
  if (roles.includes("admin") || roles.includes("super_admin")) {
    return nextPath.startsWith("/admin") ? nextPath : "/admin";
  }
  if (user?.accountStatus === "pending_accreditation") {
    return "/accreditation";
  }
  return nextPath || DEFAULT_BUYER_DESTINATION;
}

export default function LoginPage() {
  const router = useRouter();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [code, setCode] = useState("");
  const [twoFactorRequired, setTwoFactorRequired] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<AuthErrors>({});
  const [nextPath, setNextPath] = useState(DEFAULT_BUYER_DESTINATION);
  const [notices, setNotices] = useState({ verified: false, restored: false, checkout: false });

  useEffect(() => {
    const destination = getNextPathFromLocation();
    setNextPath(destination);
    if (!sessionPending && session?.user) {
      router.replace(pickDestination(session.user as { role?: string[]; accountStatus?: string }, destination));
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const oauthError = params.get("error");
    const oauthDescription = params.get("error_description") || "";
    if (/restore your account/i.test(oauthDescription) || (oauthError === "ACCOUNT_RESTRICTED" && !oauthDescription)) {
      router.replace(withNextPath("/account-recovery?blocked=true", destination));
      return;
    }
    const googleError = oauthDescription || oauthError;
    if (googleError) setErrors({ form: googleError });
    setNotices({
      verified: params.get("verified") === "true",
      restored: params.get("restored") === "true",
      checkout: Boolean(destination && destination !== DEFAULT_BUYER_DESTINATION),
    });
  }, [sessionPending, session, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = Object.fromEntries(
      Object.entries({ email: validateEmail(email), password: validatePassword(password) }).filter(([, val]) => val),
    ) as AuthErrors;
    if (Object.keys(nextErrors).length) return setErrors(nextErrors);
    setLoading(true);
    setErrors({});
    try {
      const cleanEmail = email.trim().toLowerCase();
      const response = await authClient.signIn.email({ email: cleanEmail, password, rememberMe }, { headers: await recaptchaHeaders("sign_in") });
      if ((response.data as unknown as { twoFactorRedirect?: boolean } | undefined)?.twoFactorRedirect) {
        setTwoFactorRequired(true);
        return;
      }
      if (response.error) {
        const errObj = response.error as { code?: string; message?: string };
        const msg = errObj.message || "";
        if (errObj.code === "ACCOUNT_RESTRICTED") {
          // Only automated trust blocks say "restore your account"; admin actions show the restriction directly.
          if (/restore your account/i.test(msg)) {
            router.replace(withNextPath(`/account-recovery?email=${encodeURIComponent(cleanEmail)}&blocked=true`, nextPath));
          } else {
            setErrors({ form: msg || "Your account is currently restricted." });
          }
          return;
        }
        if (errObj.code === "EMAIL_NOT_VERIFIED" || /email not verified/i.test(msg)) {
          await authClient.emailOtp.sendVerificationOtp({ email: cleanEmail, type: "email-verification" }, { headers: await recaptchaHeaders("send_code") }).catch(() => {});
          router.replace(withNextPath(`/verify-email?email=${encodeURIComponent(cleanEmail)}&sent=true`, nextPath));
          return;
        }
        if (errObj.code === "INVALID_EMAIL_OR_PASSWORD" || !msg) {
          setErrors({ form: "The email or password you entered is incorrect." });
        } else {
          setErrors({ form: msg });
        }
        return;
      }
      const signedInUser = response.data?.user as
        | { emailVerified?: boolean; isActive?: boolean; role?: string[]; accountStatus?: string }
        | undefined;
      if (signedInUser?.accountStatus === "pending_accreditation") {
        router.replace("/accreditation");
        return;
      }
      if (signedInUser?.isActive === false) {
        router.replace(withNextPath(`/account-recovery?email=${encodeURIComponent(cleanEmail)}&blocked=true`, nextPath));
        return;
      }
      if (!signedInUser?.emailVerified) {
        await authClient.emailOtp.sendVerificationOtp({ email: cleanEmail, type: "email-verification" }, { headers: await recaptchaHeaders("send_code") });
        router.replace(withNextPath(`/verify-email?email=${encodeURIComponent(cleanEmail)}`, nextPath));
        return;
      }
      router.replace(pickDestination(signedInUser, nextPath));
    } catch {
      setErrors({ form: "We could not connect. Check your connection and try again." });
    } finally {
      setLoading(false);
    }
  }

  async function handleTwoFactor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!code.trim()) return setErrors({ code: "Enter your authenticator code." });
    setLoading(true);
    setErrors({});
    try {
      const response = await authClient.twoFactor.verifyTotp({ code: code.trim() });
      if (response.error) {
        const status = (response.error as { status?: number }).status;
        return setErrors(
          status && status >= 500
            ? { form: "The server could not check your sign-in code. Your two-factor setup may need a reset." }
            : { code: "That code is invalid or expired." },
        );
      }
      const verifiedUser = (response.data as { user?: { role?: string[]; accountStatus?: string } } | undefined)?.user;
      router.replace(pickDestination(verifiedUser, nextPath));
    } catch {
      setErrors({ form: "We could not verify the code. Try again." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title={twoFactorRequired ? "Two-factor verification" : "Sign in to Agrivive"}
      description={twoFactorRequired ? "Enter your 6-digit authenticator code to proceed." : "Welcome back! Enter your details to continue."}
      footer={
        twoFactorRequired ? (
          <button type="button" className="font-semibold text-agrivive-primary underline" onClick={() => { setTwoFactorRequired(false); setCode(""); setErrors({}); }}>
            Back to sign in
          </button>
        ) : (
          <p className="text-sm text-agrivive-stone">
            Don&apos;t have an account?{" "}
            <Link
              href={withNextPath("/signup", nextPath)}
              className="inline-flex items-center gap-1 font-semibold text-agrivive-primary hover:text-agrivive-terracotta hover:underline transition-colors"
            >
              <span>Sign up now</span>
              <UserPlus aria-hidden="true" className="size-3.5" />
            </Link>
          </p>
        )
      }
    >
      <AuthAlerts verifiedNotice={notices.verified} restoredNotice={notices.restored} checkoutNotice={notices.checkout} formError={errors.form} />

      {!twoFactorRequired ? (
        <div className="space-y-4">
          <GoogleSignInButton nextPath={nextPath} />
          <div className="flex items-center gap-3 text-xs font-medium text-agrivive-muted">
            <span className="h-px flex-1 bg-agrivive-border/80" />
            <span className="text-xs font-semibold uppercase tracking-wider text-agrivive-muted/80">or sign in with email</span>
            <span className="h-px flex-1 bg-agrivive-border/80" />
          </div>
        </div>
      ) : null}

      <form onSubmit={twoFactorRequired ? handleTwoFactor : handleSubmit} aria-busy={loading} className="mt-4 space-y-4">
        {twoFactorRequired ? (
          <LoginTwoFactorSection code={code} onChangeCode={(nextCode) => { setCode(nextCode); if (errors.code) setErrors((prev) => ({ ...prev, code: undefined })); }} error={errors.code} />
        ) : (
          <>
            <AuthInput
              id="email"
              label="Email"
              type="email"
              icon={<Mail className="size-4" />}
              autoComplete="email"
              placeholder="email@example.com"
              value={email}
              onChange={(e) => { setEmail(e.target.value); if (errors.email || errors.form) setErrors((prev) => ({ ...prev, email: undefined, form: undefined })); }}
              error={errors.email}
            />
            <PasswordInput
              id="password"
              label="Password"
              autoComplete="current-password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); if (errors.password || errors.form) setErrors((prev) => ({ ...prev, password: undefined, form: undefined })); }}
              error={errors.password}
            />
            <LoginRememberRow rememberMe={rememberMe} onRememberMeChange={setRememberMe} nextPath={nextPath} />
          </>
        )}

        <Button
          type="submit"
          disabled={loading}
          className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-agrivive-primary text-sm font-semibold text-white shadow-md transition-all duration-150 hover:bg-agrivive-primary/90 hover:shadow-lg active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-agrivive-primary/30"
        >
          {loading ? <Spinner data-icon="inline-start" /> : <LogIn className="size-4" />}
          <span>{twoFactorRequired ? "Verify and continue" : "Sign In to Agrivive"}</span>
        </Button>
      </form>
    </AuthShell>
  );
}
