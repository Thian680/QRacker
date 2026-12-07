import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { formatTime } from "../lib/format";
import { useLoad } from "../lib/useLoad";
import { formatCountdown, pickSession, toEpoch } from "../lib/sessionTime";
import PixelAlarmClock from "./PixelAlarmClock";
import SessionDetailsModal from "./SessionDetailsModal";

const DISMISS_KEY = "qracker:dismissed-session-alert";

// A session can be dismissed for this visit. Dismissing is per (session, phase): if a student
// dismisses the "starting soon" banner, it still comes back the moment that same session flips
// to "ongoing", since that is a more urgent, different thing to tell them.
function readDismissed() {
  try {
    const raw = sessionStorage.getItem(DISMISS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeDismissed(value) {
  try {
    sessionStorage.setItem(DISMISS_KEY, JSON.stringify(value));
  } catch {
    /* private browsing or storage disabled: dismissing just won't survive a reload */
  }
}

// A banner that tells a student when a session is open or about to start, anywhere in the student
// area. Checks the server every 60 seconds (the "every" below) so an edited or deleted session is
// caught quickly, and ticks its own countdown every second in between so the number stays live.
export default function SessionAlert() {
  const page = useLoad(api.todaySessions, [], 60000);
  const [, forceTick] = useState(0);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [dismissed, setDismissed] = useState(readDismissed);
  const offsetRef = useRef(0); // server time minus this device's clock, in case the device's clock is off

  useEffect(() => {
    if (page.data) offsetRef.current = page.data.server_epoch_ms - Date.now();
  }, [page.data]);

  useEffect(() => {
    const id = setInterval(() => forceTick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const sessions = page.data?.sessions;
  if (!sessions || sessions.length === 0) return null;

  const now = Date.now() + offsetRef.current;
  const picked = pickSession(sessions, now);
  if (!picked) return null;

  const { session, phase } = picked;
  const isDismissed = dismissed?.id === session.id && dismissed?.phase === phase;

  function dismiss(event) {
    event.stopPropagation();
    const value = { id: session.id, phase };
    setDismissed(value);
    writeDismissed(value);
  }

  if (isDismissed) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setDetailsOpen(true)}
        className={`card flex w-full flex-wrap items-center justify-between gap-3 border-l-4 p-4 text-left transition-colors ${
          phase === "ongoing" ? "border-l-brand hover:bg-brand-tint/40" : "border-l-warn hover:bg-paper"
        }`}
      >
        <div className="flex items-center gap-3">
          {phase === "ongoing" ? (
            <span className="h-3 w-3 shrink-0 rounded-full bg-brand" aria-hidden="true" />
          ) : (
            <PixelAlarmClock className="h-6 w-6 shrink-0" />
          )}
          <div>
            <p className="font-semibold">
              {phase === "ongoing"
                ? `Session ongoing: ${session.title}`
                : `Starting in ${formatCountdown(toEpoch(session.session_date, session.start_time) - now)}: ${session.title}`}
            </p>
            <p className="text-sm text-muted">
              {phase === "ongoing"
                ? `Ends at ${formatTime(session.end_time)} · Late after ${formatTime(session.late_after)}`
                : `${formatTime(session.start_time)} to ${formatTime(session.end_time)} today`}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {phase === "ongoing" ? (
            <Link
              to="/student/scan"
              onClick={(event) => event.stopPropagation()}
              className="btn btn-primary btn-sm"
            >
              Scan now
            </Link>
          ) : (
            <span className="btn btn-secondary btn-sm">View details</span>
          )}
          <button type="button" onClick={dismiss} className="px-2 text-xs font-medium text-muted underline">
            Later
          </button>
        </div>
      </button>

      <SessionDetailsModal picked={picked} open={detailsOpen} onClose={() => setDetailsOpen(false)} />
    </>
  );
}
