"use client";

import { useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { Image as ImageIcon, Loader2, Send, X } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { uploadConversationAttachment } from "../api";

export function ConversationInput({
  onSendMessage,
  sending,
  requiresAuth,
  error,
  draft,
  onDraftChange,
  inputRef,
}: {
  onSendMessage: (content: string) => Promise<boolean>;
  sending: boolean;
  requiresAuth: boolean;
  error?: string | null;
  draft: string;
  onDraftChange: (next: string) => void;
  inputRef?: React.RefObject<HTMLTextAreaElement | null>;
}) {
  const [attachment, setAttachment] = useState<{ url: string; filename: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (uploading) return;
    let content = draft.trim();
    if (attachment) {
      content = content ? `${content}\n${attachment.url}` : attachment.url;
    }
    if (!content) return;

    if (await onSendMessage(content)) {
      onDraftChange("");
      setAttachment(null);
      setUploadError(null);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    setUploading(true);
    setUploadError(null);
    try {
      const res = await uploadConversationAttachment(file);
      setAttachment(res);
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : "Failed to upload photo");
    } finally {
      setUploading(false);
    }
  }

  if (requiresAuth) {
    return (
      <div className="border-t border-agrivive-border bg-[#FAF9F6] p-4 text-center">
        <p className="text-sm text-agrivive-muted">Sign in to message this seller.</p>
        <Link
          href="/login?next=%2Fmessages"
          className="mt-2.5 inline-flex min-h-11 items-center rounded-full bg-agrivive-primary px-5 text-xs font-semibold text-white transition-colors hover:bg-agrivive-primaryPressed"
        >
          Sign in to message
        </Link>
      </div>
    );
  }

  const canSend = !sending && !uploading && Boolean(draft.trim() || attachment);

  return (
    <div className="border-t border-agrivive-border bg-white px-4 py-3 sm:px-5">
      {error || uploadError ? (
        <Alert variant="destructive" className="mb-2.5 text-xs">
          <AlertDescription>{error || uploadError}</AlertDescription>
        </Alert>
      ) : null}

      {uploading ? (
        <div className="mb-2.5 flex items-center gap-2 rounded-xl bg-agrivive-mist px-3 py-2 text-xs font-medium text-agrivive-primaryPressed">
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          <span>Uploading photo...</span>
        </div>
      ) : null}

      {attachment && !uploading ? (
        <div className="mb-2.5 flex items-center justify-between rounded-xl border border-agrivive-border bg-[#FAF9F6] p-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <img src={attachment.url} alt="" className="size-10 shrink-0 rounded-lg object-cover" />
            <span className="truncate text-xs font-medium text-agrivive-text">{attachment.filename}</span>
          </div>
          <button
            type="button"
            onClick={() => setAttachment(null)}
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-agrivive-muted hover:bg-white hover:text-agrivive-text"
            aria-label="Remove attached photo"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <form
        onSubmit={handleSend}
        className="flex items-end gap-2 rounded-2xl border border-agrivive-border bg-[#FAF9F6] p-1.5 transition-colors focus-within:border-agrivive-primary focus-within:bg-white"
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileSelect}
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
        />

        <button
          type="button"
          aria-label="Attach photo"
          disabled={uploading || sending}
          onClick={() => fileInputRef.current?.click()}
          className="flex size-11 shrink-0 items-center justify-center rounded-xl text-agrivive-muted transition-colors hover:bg-agrivive-mist hover:text-agrivive-primary disabled:opacity-50"
        >
          <ImageIcon className="size-5" aria-hidden="true" />
        </button>

        <div className="min-w-0 flex-1 py-1">
          <label htmlFor="conversation-message-input" className="sr-only">Write a message</label>
          <textarea
            ref={inputRef}
            id="conversation-message-input"
            value={draft}
            onChange={(e) => onDraftChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Write a message..."
            maxLength={2000}
            rows={1}
            disabled={sending}
            className="max-h-28 min-h-8 w-full resize-none bg-transparent py-1 text-sm text-agrivive-text placeholder:text-agrivive-muted disabled:opacity-50"
          />
        </div>

        <button
          type="submit"
          disabled={!canSend}
          aria-label="Send message"
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-agrivive-primary px-4 text-xs font-semibold text-white transition-colors hover:bg-agrivive-primaryPressed disabled:bg-agrivive-border disabled:text-agrivive-muted"
        >
          <Send className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}
