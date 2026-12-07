import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import { formatDate, formatTime, yearLabel } from "../../lib/format";
import { useLoad } from "../../lib/useLoad";
import { useAuth } from "../../context/AuthContext";
import Avatar from "../../components/Avatar";
import Notice from "../../components/Notice";
import StatusBadge from "../../components/StatusBadge";
import TodaySessionsCard from "../../components/TodaySessionsCard";

function Stat({ value, label, color }) {
  return (
    <div className="card p-5">
      <p className={`font-pixel text-4xl leading-none ${color}`}>{value}</p>
      <p className="mt-2 text-sm text-muted">{label}</p>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const history = useLoad(api.myAttendance);
  const records = history.data?.records;

  return (
    <div className="page">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={user.full_name} src={user.avatar_url} size="h-16 w-16" text="text-xl" />
          <div>
            <h1 className="page-title">Hello, {user.full_name.split(" ")[0]}</h1>
            <p className="text-muted">{user.student_id}, {yearLabel(user.year_level)}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/profile" className="btn btn-secondary">My profile</Link>
          <Link to="/student/scan" className="btn btn-primary">Scan attendance</Link>
        </div>
      </div>

      <div className="mt-6"><Notice>{history.error}</Notice></div>
      {!records && !history.error && <p className="mt-6 text-muted" role="status">Loading...</p>}

      {records && (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <Stat value={records.filter((r) => r.status === "present").length} label="Times present" color="text-brand" />
            <Stat value={records.filter((r) => r.status === "late").length} label="Times late" color="text-warn" />
            <Stat value={records.length} label="Sessions recorded" color="text-ink" />
          </div>

          <TodaySessionsCard />

          <section className="mt-10">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold">Latest check-ins</h2>
              <Link to="/student/history" className="text-sm font-semibold text-brand underline">See full history</Link>
            </div>
            {records.length === 0 ? (
              <div className="card mt-4 p-6">
                <p className="text-muted">You have not checked in to any session yet. When your class shows a QR code, open Scan and point your camera at it.</p>
              </div>
            ) : (
              <ul className="card mt-4 divide-y divide-line">
                {records.slice(0, 5).map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <div>
                      <p className="font-semibold">{r.title}</p>
                      <p className="text-sm text-muted">{formatDate(r.session_date)}, {formatTime(r.start_time)}</p>
                    </div>
                    <StatusBadge status={r.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
