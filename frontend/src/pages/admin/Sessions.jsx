import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import { formatDate, formatTime, todayISO } from "../../lib/format";
import { useAction } from "../../lib/useAction";
import { useLoad } from "../../lib/useLoad";
import ConfirmModal from "../../components/ConfirmModal";
import Modal from "../../components/Modal";
import Notice from "../../components/Notice";
import QRDisplay from "../../components/QRDisplay";

// The create / edit form. `session` is the session being edited, or null for a new one.
function SessionForm({ session, onSaved, onCancel }) {
  const [form, setForm] = useState({
    title: session?.title || "",
    session_date: session?.session_date || todayISO(),
    start_time: session?.start_time.slice(0, 5) || "08:00",
    late_after: session?.late_after.slice(0, 5) || "08:15",
    end_time: session?.end_time.slice(0, 5) || "09:00",
  });
  const [formError, setFormError] = useState("");
  const save = useAction();
  const set = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    if (!(form.start_time < form.late_after && form.late_after <= form.end_time)) {
      return setFormError("Times must go in order: start, then late after, then end.");
    }
    setFormError("");

    const body = { ...form, title: form.title.trim() };
    const request = session ? () => api.updateSession(session.id, body) : () => api.createSession(body);
    if (await save.run(request)) onSaved(session ? "Session updated." : "Session created.");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Notice>{formError || save.error}</Notice>
      <div>
        <label htmlFor="title" className="label">Title</label>
        <input id="title" className="input" value={form.title} onChange={set("title")} maxLength={150} placeholder="For example: Morning Attendance" required />
      </div>
      <div>
        <label htmlFor="session_date" className="label">Date</label>
        <input id="session_date" type="date" className="input" value={form.session_date} onChange={set("session_date")} required />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="start_time" className="label">Starts</label>
          <input id="start_time" type="time" className="input" value={form.start_time} onChange={set("start_time")} required />
        </div>
        <div>
          <label htmlFor="late_after" className="label">Late after</label>
          <input id="late_after" type="time" className="input" value={form.late_after} onChange={set("late_after")} required />
        </div>
        <div>
          <label htmlFor="end_time" className="label">Ends</label>
          <input id="end_time" type="time" className="input" value={form.end_time} onChange={set("end_time")} required />
        </div>
      </div>
      <p className="help">Students can scan between the start and end time. Scans after the late time are marked late.</p>
      <div className="flex gap-2">
        <button type="submit" className="btn btn-primary" disabled={save.busy}>{save.busy ? "Saving..." : "Save session"}</button>
        <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

// Inside the "Show QR" popup: the QR code and the typeable code, plus "make a new code".
function QRBody({ session, onChanged }) {
  const [confirming, setConfirming] = useState(false);
  const regenerate = useAction();

  async function makeNewCode() {
    let updated;
    const ok = await regenerate.run(async () => {
      updated = (await api.regenerateToken(session.id)).session;
    });
    if (ok) {
      setConfirming(false);
      onChanged(updated);
    }
  }

  return (
    <div className="space-y-4 text-center">
      <QRDisplay code={session.qr_token} size={300} />
      <p className="text-sm text-muted">
        {formatDate(session.session_date)}, {formatTime(session.start_time)} to {formatTime(session.end_time)}.
      </p>
      <Notice>{regenerate.error}</Notice>
      {confirming ? (
        <div className="space-y-2">
          <p className="text-sm">The current code will stop working. Make a new one?</p>
          <div className="flex justify-center gap-2">
            <button type="button" className="btn btn-danger btn-sm" disabled={regenerate.busy} onClick={makeNewCode}>Make new code</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setConfirming(false)}>Keep current code</button>
          </div>
        </div>
      ) : (
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setConfirming(true)}>Make a new code</button>
      )}
    </div>
  );
}

export default function Sessions() {
  const list = useLoad(api.listSessions);
  const [notice, setNotice] = useState({ type: "ok", text: "" });
  const [editing, setEditing] = useState(null); // null = closed, {} = new session, or the session being edited
  const [qrSession, setQrSession] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const remove = useAction();

  const sessions = list.data?.sessions;

  function saved(message) {
    setEditing(null);
    setNotice({ type: "ok", text: message });
    list.reload();
  }

  async function confirmDelete() {
    if (await remove.run(() => api.deleteSession(deleting.id))) {
      setNotice({ type: "ok", text: `"${deleting.title}" was deleted.` });
      setDeleting(null);
      list.reload();
    }
  }

  return (
    <div className="page">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Sessions</h1>
        <button type="button" className="btn btn-primary" onClick={() => setEditing({})}>New session</button>
      </div>

      <div className="mt-4 space-y-2">
        <Notice type={notice.type}>{notice.text}</Notice>
        <Notice>{list.error}</Notice>
      </div>

      <div className="card mt-6 overflow-x-auto">
        {!sessions ? (
          <p className="p-6 text-muted" role="status">{list.error ? "Could not load sessions." : "Loading sessions..."}</p>
        ) : sessions.length === 0 ? (
          <div className="p-6">
            <p className="text-muted">No sessions yet. Create one to get a QR code students can scan.</p>
            <button type="button" className="btn btn-primary mt-4" onClick={() => setEditing({})}>Create a session</button>
          </div>
        ) : (
          <table className="table-stack w-full">
            <thead>
              <tr>
                <th className="th">Session</th>
                <th className="th">Date</th>
                <th className="th">Time</th>
                <th className="th">Recorded</th>
                <th className="th"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((s) => (
                <tr key={s.id}>
                  <td className="td font-semibold">{s.title}</td>
                  <td className="td whitespace-nowrap" data-label="Date">{formatDate(s.session_date)}</td>
                  <td className="td whitespace-nowrap" data-label="Time">
                    <div>
                      {formatTime(s.start_time)} to {formatTime(s.end_time)}
                      <span className="block text-muted">Late after {formatTime(s.late_after)}</span>
                    </div>
                  </td>
                  <td className="td" data-label="Recorded">{s.record_count}</td>
                  <td className="td">
                    <div className="flex flex-wrap gap-2 md:justify-end">
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => setQrSession(s)}>Show QR</button>
                      <Link to={`/admin/sessions/${s.id}`} className="btn btn-secondary btn-sm">Attendance</Link>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(s)}>Edit</button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleting(s)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing?.id ? "Edit session" : "New session"}>
        {editing !== null && <SessionForm key={editing.id ?? "new"} session={editing.id ? editing : null} onSaved={saved} onCancel={() => setEditing(null)} />}
      </Modal>

      <Modal open={Boolean(qrSession)} onClose={() => { setQrSession(null); list.reload(); }} title={qrSession?.title || "QR code"}>
        {qrSession && <QRBody session={qrSession} onChanged={setQrSession} />}
      </Modal>

      <ConfirmModal open={Boolean(deleting)} title="Delete session" confirmLabel="Delete session" busy={remove.busy} error={remove.error} onConfirm={confirmDelete} onClose={() => setDeleting(null)}>
        <p>Delete <strong>{deleting?.title}</strong>? All {deleting?.record_count} attendance records in it will be deleted too.</p>
      </ConfirmModal>
    </div>
  );
}
