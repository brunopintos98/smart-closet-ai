import { copy } from "@/copy/es-AR";

export type Status = "working" | "comingSoon";

const STYLES: Record<Status, string> = {
  working: "bg-status-working-bg text-status-working ring-status-working/25",
  comingSoon: "bg-status-soon-bg text-status-soon ring-status-soon/25",
};

const DOT: Record<Status, string> = {
  working: "bg-status-working",
  comingSoon: "bg-status-soon",
};

/**
 * Working is the default and carries no badge in the app. Screens show only
 * "Próximamente"; the "working" variant is used on /about, which lists every
 * capability with its state.
 */
export function StatusBadge({ status, className = "" }: { status: Status; className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium tracking-wide ring-1 ring-inset ${STYLES[status]} ${className}`}
    >
      <span className={`size-1.5 rounded-full ${DOT[status]}`} aria-hidden="true" />
      {copy.status[status]}
    </span>
  );
}
