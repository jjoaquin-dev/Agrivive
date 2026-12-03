"use client";

import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { AdminDialog } from "./AdminDialog";
import { createAdmin } from "../api/superAdmin";

export function CreateAdminModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [sendResetEmail, setSendResetEmail] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError("Enter the Admin's full name.");
    if (!email.trim()) return setError("Enter a valid email address.");
    if (password && password.length < 8) {
      return setError("Initial password must be at least 8 characters, or leave blank to send a reset link.");
    }

    setBusy(true);
    setError(null);
    try {
      await createAdmin({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() || null,
        password: password || undefined,
        sendResetEmail: password ? sendResetEmail : true,
      });
      setName("");
      setEmail("");
      setPhone("");
      setPassword("");
      onCreated();
      onClose();
    } catch (err) {
      setError((err as Error)?.message || "Could not create Admin account.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminDialog
      open={open}
      onClose={onClose}
      busy={busy}
      title="Create Admin Account"
      description="New Admins start with zero permissions. Grant permissions after creating the account."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <p role="alert" className="rounded-xl border border-[#F5B5B5] bg-[#FDE8E8]/60 px-3.5 py-2.5 text-xs font-semibold text-[#991B1B]">
            {error}
          </p>
        ) : null}

        <div>
          <label htmlFor="admin-create-name" className="block text-xs font-semibold text-neutral-800">
            Full name
          </label>
          <input
            id="admin-create-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            className="mt-1.5 h-11 w-full rounded-xl border border-agrivive-border bg-white px-3.5 text-sm text-neutral-900"
          />
        </div>

        <div>
          <label htmlFor="admin-create-email" className="block text-xs font-semibold text-neutral-800">
            Email address (cannot be changed later)
          </label>
          <input
            id="admin-create-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="email@example.com"
            className="mt-1.5 h-11 w-full rounded-xl border border-agrivive-border bg-white px-3.5 text-sm text-neutral-900"
          />
        </div>

        <div>
          <label htmlFor="admin-create-phone" className="block text-xs font-semibold text-neutral-800">
            Phone number (optional)
          </label>
          <input
            id="admin-create-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone number"
            className="mt-1.5 h-11 w-full rounded-xl border border-agrivive-border bg-white px-3.5 text-sm text-neutral-900"
          />
        </div>

        <div>
          <label htmlFor="admin-create-password" className="block text-xs font-semibold text-neutral-800">
            Initial password (optional, minimum 8 characters)
          </label>
          <input
            id="admin-create-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Leave empty to send a password setup link"
            className="mt-1.5 h-11 w-full rounded-xl border border-agrivive-border bg-white px-3.5 text-sm text-neutral-900"
          />
        </div>

        {password ? (
          <label htmlFor="admin-create-reset" className="flex min-h-11 items-center gap-2.5 text-xs font-medium text-neutral-700">
            <input
              id="admin-create-reset"
              type="checkbox"
              checked={sendResetEmail}
              onChange={(e) => setSendResetEmail(e.target.checked)}
              className="size-4 accent-agrivive-primary"
            />
            <span>Also send a password reset email to this Admin</span>
          </label>
        ) : null}

        <div className="flex justify-end gap-2.5 pt-2">
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={onClose}
            className="min-h-11 rounded-xl px-4 text-sm font-semibold"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={busy}
            className="min-h-11 rounded-xl bg-agrivive-primary px-5 text-sm font-semibold text-white hover:bg-agrivive-primaryPressed"
          >
            {busy ? "Creating..." : "Create Admin Account"}
          </Button>
        </div>
      </form>
    </AdminDialog>
  );
}
