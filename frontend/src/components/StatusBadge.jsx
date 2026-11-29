// Each status has a label AND a square marker shape, so color is never the only signal.
const STYLES = {
  present: { label: "Present", box: "bg-brand-tint text-brand-dark", mark: "bg-brand-dark" },
  late: { label: "Late", box: "bg-warn-tint text-warn", mark: "bg-gradient-to-br from-warn from-50% to-transparent to-50% border border-warn" },
  absent: { label: "Absent", box: "bg-bad-tint text-bad", mark: "border-2 border-bad" },
  pending: { label: "Pending", box: "bg-info-tint text-info", mark: "border-2 border-dashed border-info" },
};

export default function StatusBadge({ status }) {
  const style = STYLES[status] || STYLES.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-sm px-2 py-0.5 text-xs font-semibold ${style.box}`}>
      <span aria-hidden="true" className={`h-2.5 w-2.5 ${style.mark}`} />
      {style.label}
    </span>
  );
}
