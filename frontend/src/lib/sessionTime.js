// Shared time math for "is this session ongoing/upcoming/ended", used by the banner, its details
// popup, and the full today's-sessions list, so all three always agree.

// The Philippines has no daylight saving, so this offset is always correct.
const MANILA_OFFSET = "+08:00";

export function toEpoch(sessionDate, time) {
  return new Date(`${sessionDate}T${time}${MANILA_OFFSET}`).getTime();
}

// "ongoing" | "upcoming" | "ended"
export function phaseOf(session, now) {
  const start = toEpoch(session.session_date, session.start_time);
  const end = toEpoch(session.session_date, session.end_time);
  if (now < start) return "upcoming";
  if (now > end) return "ended";
  return "ongoing";
}

// "2:05" under an hour, "1:02:05" once it reaches an hour.
export function formatCountdown(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${m}:${ss}`;
}

// Out of today's sessions, picks the one the student most needs to see right now:
// an ongoing session first, otherwise the next one coming up. Returns null if neither exists.
// (Ended sessions are deliberately left out: that's what the full list on the dashboard is for.)
export function pickSession(sessions, now) {
  let ongoing = null;
  let upcoming = null;

  for (const session of sessions) {
    const phase = phaseOf(session, now);
    const start = toEpoch(session.session_date, session.start_time);

    if (phase === "ongoing") {
      if (!ongoing || start < toEpoch(ongoing.session_date, ongoing.start_time)) ongoing = session;
    } else if (phase === "upcoming") {
      if (!upcoming || start < toEpoch(upcoming.session_date, upcoming.start_time)) upcoming = session;
    }
  }

  if (ongoing) return { session: ongoing, phase: "ongoing" };
  if (upcoming) return { session: upcoming, phase: "upcoming" };
  return null;
}
