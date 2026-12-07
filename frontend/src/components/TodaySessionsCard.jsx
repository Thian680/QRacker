import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import { formatTime } from "../lib/format";
import { useLoad } from "../lib/useLoad";
import { phaseOf } from "../lib/sessionTime";
import PhaseBadge from "./PhaseBadge";
import SessionDetailsModal from "./SessionDetailsModal";

// Shows every session happening today, each with its own status, so a student can see the whole
// day at a glance. The banner at the top of the page (SessionAlert) still only calls out the one
// that matters most right now; this is the "show me everything" view.
export default function TodaySessionsCard() {
  const page = useLoad(api.todaySessions, [], 60000);
  const [, forceTick] = useState(0);
  const [selected, setSelected] = useState(null); // the session+phase shown in the details popup
  const offsetRef = useRef(0);

  useEffect(() => {
    if (page.data) offsetRef.current = page.data.server_epoch_ms - Date.now();
  }, [page.data]);

  useEffect(() => {
    const id = setInterval(() => forceTick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const sessions = page.data?.sessions;
  if (page.error || !sessions || sessions.length === 0) return null; // nothing today: no empty card

  const now = Date.now() + offsetRef.current;

  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold">Today's sessions</h2>
      <ul className="card mt-4 divide-y divide-line">
        {sessions.map((session) => {
          const phase = phaseOf(session, now);
          return (
            <li key={session.id}>
              <button
                type="button"
                onClick={() => setSelected({ session, phase })}
                className={`flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left transition-colors hover:bg-paper ${
                  phase === "ended" ? "opacity-60" : ""
                }`}
              >
                <div>
                  <p className="font-semibold">{session.title}</p>
                  <p className="text-sm text-muted">
                    {formatTime(session.start_time)} to {formatTime(session.end_time)} · Late after {formatTime(session.late_after)}
                  </p>
                </div>
                <PhaseBadge phase={phase} />
              </button>
            </li>
          );
        })}
      </ul>

      <SessionDetailsModal picked={selected} open={Boolean(selected)} onClose={() => setSelected(null)} />
    </section>
  );
}
