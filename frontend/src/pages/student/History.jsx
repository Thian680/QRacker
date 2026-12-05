import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import { formatDate, formatDateTime, formatTime } from "../../lib/format";
import { useLoad } from "../../lib/useLoad";
import Notice from "../../components/Notice";
import StatusBadge from "../../components/StatusBadge";

export default function History() {
  const history = useLoad(api.myAttendance);
  const records = history.data?.records;

  return (
    <div className="page">
      <h1 className="page-title">Attendance history</h1>

      <div className="mt-6"><Notice>{history.error}</Notice></div>
      {!records && !history.error && <p className="mt-6 text-muted" role="status">Loading...</p>}

      {records && (
        <div className="card mt-6 overflow-x-auto">
          {records.length === 0 ? (
            <div className="p-6">
              <p className="text-muted">Nothing here yet. Your check-ins will show up after you scan a session's QR code.</p>
              <Link to="/student/scan" className="btn btn-primary mt-4">Scan attendance</Link>
            </div>
          ) : (
            <table className="table-stack w-full">
              <thead>
                <tr>
                  <th className="th">Session</th>
                  <th className="th">Date</th>
                  <th className="th">Status</th>
                  <th className="th">Checked in</th>
                  <th className="th">Remarks</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.id}>
                    <td className="td font-semibold">{r.title}</td>
                    <td className="td whitespace-nowrap" data-label="Date">{formatDate(r.session_date)}, {formatTime(r.start_time)}</td>
                    <td className="td" data-label="Status"><StatusBadge status={r.status} /></td>
                    <td className="td whitespace-nowrap" data-label="Checked in">
                      <div>
                        {formatDateTime(r.scanned_at)}
                        {r.method === "manual" && <span className="block text-muted">Set by admin</span>}
                      </div>
                    </td>
                    <td className="td" data-label="Remarks">{r.remarks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
