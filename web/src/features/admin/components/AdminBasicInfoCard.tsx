"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Mail, Phone } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/src/lib/auth-client";
import { updateAdminMeProfile } from "../api/me";
import type { AdminMeResponse } from "../types";

export function AdminBasicInfoCard({
  account,
  onSaved,
}: {
  account: AdminMeResponse["account"];
  onSaved: () => Promise<void>;
}) {
  const parts = (account.name || "").trim().split(/\s+/);
  const [firstName, setFirstName] = useState(parts[0] || "");
  const [lastName, setLastName] = useState(parts.slice(1).join(" ") || "");
  const [phone, setPhone] = useState(account.phone || "");
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const nextParts = (account.name || "").trim().split(/\s+/);
    setFirstName(nextParts[0] || "");
    setLastName(nextParts.slice(1).join(" ") || "");
    setPhone(account.phone || "");
  }, [account.name, account.phone]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
    if (!fullName) {
      setError("Please enter your name.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess(false);
    try {
      await updateAdminMeProfile({ name: fullName, phone: phone.trim() || null });
      await Promise.all([authClient.updateUser({ name: fullName }), onSaved()]);
      setSuccess(true);
      window.setTimeout(() => setSuccess(false), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update your profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-md">
      <div className="border-b border-border/70 pb-4">
        <h2 className="font-heading text-lg font-bold text-neutral-900">Basic Information</h2>
        <p className="text-sm text-neutral-600">
          Update your display name and contact number shown in the administrator workspace.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="admin-first-name" className="text-xs font-semibold text-neutral-700">
              First name
            </FieldLabel>
            <input
              id="admin-first-name"
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Your first name"
              className="h-11 w-full rounded-full border border-neutral-200 bg-white px-5 text-sm text-neutral-900 placeholder:text-neutral-500 shadow-sm transition-colors focus:border-agrivive-primary focus:outline-none focus:ring-2 focus:ring-agrivive-primary/15"
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="admin-last-name" className="text-xs font-semibold text-neutral-700">
              Last name
            </FieldLabel>
            <input
              id="admin-last-name"
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Your last name"
              className="h-11 w-full rounded-full border border-neutral-200 bg-white px-5 text-sm text-neutral-900 placeholder:text-neutral-500 shadow-sm transition-colors focus:border-agrivive-primary focus:outline-none focus:ring-2 focus:ring-agrivive-primary/15"
            />
          </Field>
        </div>

        <Field>
          <div className="flex items-center justify-between">
            <FieldLabel htmlFor="admin-email" className="text-xs font-semibold text-neutral-700">
              E-mail
            </FieldLabel>
            <span className="flex items-center gap-1 text-xs font-semibold text-green-700">
              <CheckCircle2 aria-hidden="true" className="size-3 text-green-700" />
              Verified
            </span>
          </div>
          <div className="relative">
            <Mail aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-neutral-500" />
            <input
              id="admin-email"
              type="email"
              value={account.email}
              readOnly
              className="h-11 w-full cursor-not-allowed rounded-full border border-neutral-200/80 bg-neutral-50 pl-11 pr-5 text-sm text-neutral-600"
            />
          </div>
        </Field>

        <Field>
          <FieldLabel htmlFor="admin-phone" className="text-xs font-semibold text-neutral-700">
            Phone number (optional)
          </FieldLabel>
          <div className="relative">
            <Phone aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-neutral-500" />
            <input
              id="admin-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+63 9XX XXX XXXX"
              className="h-11 w-full rounded-full border border-neutral-200 bg-white pl-11 pr-5 text-sm text-neutral-900 placeholder:text-neutral-500 shadow-sm transition-colors focus:border-agrivive-primary focus:outline-none focus:ring-2 focus:ring-agrivive-primary/15"
            />
          </div>
        </Field>

        {error ? (
          <Alert variant="destructive" className="text-xs">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {success ? (
          <p role="status" className="text-xs font-semibold text-green-700">
            Account information saved successfully.
          </p>
        ) : null}

        <div className="flex justify-end pt-3">
          <Button
            type="submit"
            disabled={saving}
            className="flex h-11 cursor-pointer items-center gap-2 rounded-full bg-agrivive-primary px-7 text-xs font-bold text-white shadow-sm transition hover:bg-agrivive-ink active:translate-y-px disabled:cursor-not-allowed"
          >
            {saving ? <Spinner data-icon="inline-start" /> : null}
            Save changes
          </Button>
        </div>
      </form>
    </Card>
  );
}
