"use client";

import { ArrowUp, Loader2 } from "lucide-react";
import type { FormEvent } from "react";
import { copy } from "@/copy/es-AR";
import { MAX_NOTE_LENGTH } from "@/lib/recommendation/ai/request";

const t = copy.studio.prompt;

/**
 * The Studio's only way to ask for an outfit: say where you are going and
 * send. The AI reads it, decides the occasion and dresses the avatar. What
 * is sent is announced right under the field, before sending.
 */
export function PromptComposer({
  note,
  onNoteChange,
  onSubmit,
  busy,
  aiEnabled,
  disabled,
}: {
  note: string;
  onNoteChange: (text: string) => void;
  onSubmit: () => void;
  busy: boolean;
  /** null while checking; false when AI is not configured or unreachable. */
  aiEnabled: boolean | null;
  /** No weather or no clothes yet. */
  disabled: boolean;
}) {
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!busy && !disabled && aiEnabled) onSubmit();
  };
  const canSend = !busy && !disabled && aiEnabled === true;

  return (
    <form
      onSubmit={submit}
      className="space-y-1.5"
    >
      <label htmlFor="prompt-input" className="sr-only">
        {t.label}
      </label>
      <div className="flex items-center gap-2 rounded-full bg-surface py-1 pl-4 pr-1 shadow-lg shadow-ink/10 ring-1 ring-line focus-within:ring-2 focus-within:ring-ink">
        <input
          id="prompt-input"
          className="min-w-0 flex-1 bg-transparent py-2 text-base outline-none placeholder:text-muted"
          placeholder={t.label}
          value={note}
          maxLength={MAX_NOTE_LENGTH}
          onChange={(e) => onNoteChange(e.target.value)}
          autoComplete="off"
          enterKeyHint="send"
        />
        <button
          className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-paper transition disabled:opacity-40"
          aria-label={busy ? copy.studio.thinking : t.send}
          title={t.send}
          disabled={!canSend}
        >
          {busy ? <Loader2 className="size-5 animate-spin" /> : <ArrowUp className="size-5" />}
        </button>
      </div>
      {aiEnabled === false ? (
        <p className="text-xs text-danger" role="alert">
          {copy.studio.error.offline}
        </p>
      ) : (
        <p className="text-xs text-muted">
          {busy ? copy.studio.thinking : `${t.consent} ${note.trim() ? "" : t.emptyHint}`}
        </p>
      )}
    </form>
  );
}
