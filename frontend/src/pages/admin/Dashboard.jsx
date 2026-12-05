import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import { formatDate, formatTime, todayISO } from "../../lib/format";
import { useLoad } from "../../lib/useLoad";
import { useAuth } from "../../context/AuthContext";
import Notice from "../../components/Notice";

function Stat({ value, label, children }) {
  return (
    <div className="card p-5">
      <p className="font-pixel text-4xl leading-none text-brand">{value}</p>
      <p className="mt-2 text-sm text-muted">{label}</p>
      {children}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const stats = useLoad(api.stats);
  const sessions = useLoad(api.listSessions);

  const counts = stats.data?.stats;
  const recent = sessions.data?.sessions.slice(0, 5);
  const today = todayISO();

  return (
    <div className="page">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Welcome, {user.full_name}</h1>
        <Link to="/profile" className="btn btn-secondary btn-sm">My profile</Link>
      </div>
      <div className="mt-6 space-y-2">
        <Notice>{stats.error || sessions.error}</Notice>
      </div>
      {!counts && !stats.error && <p className="mt-6 text-muted" role="status">Loading...</p>}

      {counts && (
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <Stat value={counts.pending} label="Students waiting for approval">
            {counts.pending > 0 && <Link to="/admin/pending" className="btn btn-primary btn-sm mt-4">Review them</Link>}
          </Stat>
          <Stat value={counts.students} label="Approved students" />
          <Stat value={counts.sessions} label="Sessions created" />
        </div>
      )}

      {recent && (
        <section className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Recent sessions</h2>
            <Link to="/admin/sessions" className="btn btn-secondary btn-sm">Manage sessions</Link>
          </div>

          {recent.length === 0 ? (
            <div className="card mt-4 p-6">
              <p className="text-muted">No sessions yet. Create one to get a QR code students can scan.</p>
              <Link to="/admin/sessions" className="btn btn-primary mt-4">Create a session</Link>
            </div>
          ) : (
            <ul className="card mt-4 divide-y divide-line">
              {recent.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="font-semibold">
                      {s.title}
                      {s.session_date === today && (
                        <span className="ml-2 rounded-sm bg-brand-tint px-1.5 py-0.5 text-xs font-semibold text-brand-dark">Today</span>
                      )}
                    </p>
                    <p className="text-sm text-muted">
                      {formatDate(s.session_date)}, {formatTime(s.start_time)} to {formatTime(s.end_time)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    <span className="text-muted">{s.record_count} recorded</span>
                    <Link to={`/admin/sessions/${s.id}`} className="font-semibold text-brand underline">View attendance</Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
