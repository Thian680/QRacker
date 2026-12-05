import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../../lib/api";
import { formatDate, formatDateTime, formatTime, yearLabel } from "../../lib/format";
import { safeFileName, saveFile } from "../../lib/saveFile";
import { useAction } from "../../lib/useAction";
import { useLoad } from "../../lib/useLoad";
import Modal from "../../components/Modal";
import Notice from "../../components/Notice";
import QRDisplay from "../../components/QRDisplay";
import StatusBadge from "../../components/StatusBadge";
import StudentCell from "../../components/StudentCell";

// Inside the "Change" popup: pick a status by hand (for example when a student has no phone).
function EditBody({ sessionId, record, onDone }) {
  const [status, setStatus] = useState(record.status);
  const [remarks, setRemarks] = useState(record.remarks || "");
  const action = useAction();

  async function save(event) {
    event.preventDefault();
    const ok = await action.run(() => api.setAttendance(sessionId, record.user_id, status, remarks.trim()));
    if (ok) onDone(`${record.full_name} is now marked ${status}.`);
  }

  async function clear() {
    if (await action.run(() => api.clearAttendance(sessionId, record.user_id))) {
      onDone(`${record.full_name}'s record was cleared.`);
    }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <Notice>{action.error}</Notice>
      <fieldset>
        <legend className="label">Status</legend>
        <div className="flex flex-wrap gap-4">
          {["present", "late", "absent"].map((value) => (
            <label key={value} className="flex items-center gap-2 text-sm">
              <input type="radio" name="status" value={value} checked={status === value} onChange={() => setStatus(value)} className="h-4 w-4 accent-brand" />
              {value[0].toUpperCase() + value.slice(1)}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="remarks" className="label">Remarks (optional)</label>
        <input id="remarks" className="input" maxLength={255} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="For example: no phone, no signal" />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn btn-primary" disabled={action.busy}>Save</button>
        {record.recorded && <button type="button" className="btn btn-danger" disabled={action.busy} onClick={clear}>Clear record</button>}
      </div>
    </form>
  );
}

export default function SessionAttendance() {
  const { id } = useParams();
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState(null); // the student row in the Change popup
  const [showQr, setShowQr] = useState(false);
  const [search, setSearch] = useState("");
  const [year, setYear] = useState("");
  const [status, setStatus] = useState("");
  const download = useAction();

  // Refreshes every 10 seconds, so the admin sees scans as they happen.
  const page = useLoad(() => api.sessionAttendance(id), [id], 10000);
  const { session, summary, records } = page.data || {};

  const visible = (records || []).filter((record) => {
    const text = search.trim().toLowerCase();
    const matchesText = !text || record.full_name.toLowerCase().includes(text) || record.student_id.toLowerCase().includes(text);
    return matchesText && (!year || String(record.year_level) === year) && (!status || record.status === status);
  });

  function changed(message) {
    setEditing(null);
    setNotice(message);
    page.reload();
  }

  function downloadSheet() {
    return download.run(async () => saveFile(await api.downloadAttendance(id), `${safeFileName(session.title)} attendance.docx`));
  }

  return (
    <div className="page">
      <Link to="/admin/sessions" className="text-sm font-semibold text-brand underline">Back to sessions</Link>

      <div className="mt-4 space-y-2">
        <Notice>{page.error || download.error}</Notice>
      </div>
      {!session && !page.error && <p className="mt-6 text-muted" role="status">Loading attendance...</p>}

      {session && (
        <>
          <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="page-title">{session.title}</h1>
              <p className="mt-1 text-muted">
                {formatDate(session.session_date)}, {formatTime(session.start_time)} to {formatTime(session.end_time)}. Late after {formatTime(session.late_after)}.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-secondary" disabled={download.busy} onClick={downloadSheet}>
                {download.busy ? "Preparing..." : "Download .docx"}
              </button>
              <button type="button" className="btn btn-primary" onClick={() => setShowQr(true)}>Show QR code</button>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {["present", "late", "absent"].map((key) => (
              <div key={key} className="card flex items-center gap-3 px-4 py-3">
                <span className="font-pixel text-2xl leading-none text-brand">{summary[key]}</span>
                <StatusBadge status={key} />
              </div>
            ))}
          </div>

          <div className="mt-4"><Notice type="ok">{notice}</Notice></div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <input className="input" type="search" placeholder="Search by name or student ID" aria-label="Search students" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select className="input" aria-label="Filter by year level" value={year} onChange={(e) => setYear(e.target.value)}>
              <option value="">All year levels</option>
              {[1, 2, 3, 4].map((y) => <option key={y} value={y}>{yearLabel(y)}</option>)}
            </select>
            <select className="input" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              <option value="present">Present</option>
              <option value="late">Late</option>
              <option value="absent">Absent</option>
            </select>
          </div>

          <div className="card mt-4 overflow-x-auto">
            {records.length === 0 ? (
              <p className="p-6 text-muted">No approved students yet, so there is no one to mark. Approve students first.</p>
            ) : visible.length === 0 ? (
              <p className="p-6 text-muted">No students match these filters.</p>
            ) : (
              <table className="table-stack w-full">
                <thead>
                  <tr>
                    <th className="th">Student</th>
                    <th className="th">Year level</th>
                    <th className="th">Status</th>
                    <th className="th">Recorded by</th>
                    <th className="th">Time</th>
                    <th className="th">Remarks</th>
                    <th className="th"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((record) => (
                    <tr key={record.user_id}>
                      <td className="td"><StudentCell name={record.full_name} studentId={record.student_id} avatarUrl={record.avatar_url} /></td>
                      <td className="td whitespace-nowrap" data-label="Year level">{yearLabel(record.year_level)}</td>
                      <td className="td" data-label="Status"><StatusBadge status={record.status} /></td>
                      <td className="td" data-label="Recorded by">{record.recorded ? (record.method === "manual" ? "Admin" : "QR scan") : ""}</td>
                      <td className="td whitespace-nowrap" data-label="Time">{record.recorded ? formatDateTime(record.scanned_at) : ""}</td>
                      <td className="td" data-label="Remarks">{record.remarks}</td>
                      <td className="td text-right">
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(record)}>Change</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing ? `Mark ${editing.full_name}` : ""}>
            {editing && <EditBody key={editing.user_id} sessionId={id} record={editing} onDone={changed} />}
          </Modal>

          <Modal open={showQr} onClose={() => setShowQr(false)} title={session.title}>
            <QRDisplay code={session.qr_token} size={300} />
          </Modal>
        </>
      )}
    </div>
  );
}
