// A small status pill for a session's phase, shared by the banner, its details popup, and the
// full today's-sessions list, so the wording and colors always match.

const STYLES = {
  ongoing: "bg-brand-tint text-brand-dark",
  upcoming: "bg-paper text-muted",
  ended: "bg-paper text-muted line-through decoration-1",
};

const LABELS = {
  ongoing: "Ongoing now",
  upcoming: "Starting soon",
  ended: "Ended",
};

export default function PhaseBadge({ phase, className = "" }) {
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${STYLES[phase]} ${className}`}>
      {LABELS[phase]}
    </span>
  );
}
