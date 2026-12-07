import { Link } from "react-router-dom";
import { formatDate, formatTime } from "../lib/format";
import Modal from "./Modal";
import PhaseBadge from "./PhaseBadge";

// The popup with the full picture for one session: name, date, and every time that matters.
// Shared by the banner (SessionAlert) and the full today's-sessions list, so clicking either one
// opens the exact same thing.
export default function SessionDetailsModal({ picked, open, onClose }) {
  const { session, phase } = picked || {};

  return (
    <Modal open={open} onClose={onClose} title={session?.title || "Session details"}>
      {session && (
        <div className="space-y-4">
          <PhaseBadge phase={phase} />
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <div><dt className="text-muted">Date</dt><dd className="font-semibold">{formatDate(session.session_date)}</dd></div>
            <div><dt className="text-muted">Starts</dt><dd className="font-semibold">{formatTime(session.start_time)}</dd></div>
            <div><dt className="text-muted">Late after</dt><dd className="font-semibold">{formatTime(session.late_after)}</dd></div>
            <div><dt className="text-muted">Ends</dt><dd className="font-semibold">{formatTime(session.end_time)}</dd></div>
          </dl>
          {phase !== "ended" && (
            <p className="text-sm text-muted">
              Scan before {formatTime(session.late_after)} to be marked present. Scans after that, up until{" "}
              {formatTime(session.end_time)}, are marked late.
            </p>
          )}
          {phase === "ongoing" && (
            <Link to="/student/scan" className="btn btn-primary w-full" onClick={onClose}>
              Scan now
            </Link>
          )}
        </div>
      )}
    </Modal>
  );
}
