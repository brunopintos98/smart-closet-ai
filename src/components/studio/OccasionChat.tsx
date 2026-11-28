"use client";

import { MessageCircle, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { copy, occasionLabels } from "@/copy/es-AR";
import { detectOccasion } from "@/lib/recommendation";
import { MAX_NOTE_LENGTH } from "@/lib/recommendation/ai/request";
import type { Occasion } from "@/types/wardrobe";
import { StatusBadge } from "../StatusBadge";

/**
 * With AI on, the text is sent as context for the recommendation (the
 * keyword match still preselects the occasion). Without AI it is the V1
 * keyword-only simulation.
 */
export function OccasionChat({
  aiEnabled,
  note,
  onNoteChange,
  onDetected,
}: {
  aiEnabled: boolean;
  note: string;
  onNoteChange: (text: string) => void;
  onDetected: (o: Occasion) => void;
}) {
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const chat = copy.studio.chat;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const match = detectOccasion(note);
    if (match) {
      onDetected(match.occasion);
      const occasion = occasionLabels[match.occasion].toLowerCase();
      setFeedback({ ok: true, message: aiEnabled ? chat.aiDetected(occasion, match.keyword) : chat.detected(occasion, match.keyword) });
    } else {
      setFeedback({ ok: aiEnabled, message: aiEnabled ? chat.aiNoKeyword : chat.notDetected });
    }
  };

  return (
    <section className="rounded-3xl bg-surface p-4 ring-1 ring-line" aria-labelledby="chat-label">
      <div className="mb-3 flex items-center justify-between gap-2">
        <label id="chat-label" htmlFor="chat-input" className="flex items-center gap-2 text-sm font-medium">
          <MessageCircle className="size-4" /> {chat.label}
        </label>
        <StatusBadge status={aiEnabled ? "working" : "simulated"} />
      </div>
      <form onSubmit={submit} className="flex gap-2">
        <input
          id="chat-input"
          className="field"
          placeholder={chat.placeholder}
          value={note}
          maxLength={MAX_NOTE_LENGTH}
          onChange={(e) => {
            onNoteChange(e.target.value);
            setFeedback(null);
          }}
          autoComplete="off"
          enterKeyHint="send"
        />
        <button className="btn btn-primary px-4" aria-label={chat.send} disabled={!note.trim()}>
          <Send className="size-4" />
        </button>
      </form>
      {feedback && (
        <p className={`mt-2 text-sm ${feedback.ok ? "text-status-working" : "text-muted"}`} aria-live="polite">
          {feedback.message}
        </p>
      )}
      {aiEnabled ? (
        <p className="mt-3 text-xs text-muted">{chat.aiHint}</p>
      ) : (
        <p className="mt-3 flex items-start gap-2 text-xs text-muted">
          <StatusBadge status="comingSoon" />
          <span className="pt-0.5">{chat.notice}</span>
        </p>
      )}
    </section>
  );
}
