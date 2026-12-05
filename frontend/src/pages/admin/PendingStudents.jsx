import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { formatDate, yearLabel } from "../../lib/format";
import { useAction } from "../../lib/useAction";
import { useLoad } from "../../lib/useLoad";
import ConfirmModal from "../../components/ConfirmModal";
import EditStudentModal from "../../components/EditStudentModal";
import Modal from "../../components/Modal";
import Notice from "../../components/Notice";
import StudentCell from "../../components/StudentCell";

// Inside the "Review" popup: the student's details, their two photos, and Approve / Reject.
function ReviewBody({ student, onDone }) {
  const [photos, setPhotos] = useState({ id: null, selfie: null, error: "" });
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const action = useAction();

  // The photos are protected, so they are fetched with the admin's token and shown from memory.
  useEffect(() => {
    let active = true;
    const urls = [];
    Promise.all([api.userPhotoUrl(student.id, "id"), api.userPhotoUrl(student.id, "selfie")])
      .then(([id, selfie]) => {
        urls.push(id, selfie);
        if (active) setPhotos({ id, selfie, error: "" });
      })
      .catch((error) => active && setPhotos({ id: null, selfie: null, error: error.message }));
    return () => {
      active = false;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [student.id]);

  async function finish(request, message) {
    if (await action.run(request)) onDone(message);
  }

  return (
    <div className="space-y-5">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        <div><dt className="text-muted">Name</dt><dd className="font-semibold">{student.full_name}</dd></div>
        <div><dt className="text-muted">Student ID</dt><dd className="font-semibold">{student.student_id}</dd></div>
        <div><dt className="text-muted">Year level</dt><dd className="font-semibold">{yearLabel(student.year_level)}</dd></div>
        <div><dt className="text-muted">Email</dt><dd className="break-all font-semibold">{student.email}</dd></div>
      </dl>

      <Notice>{photos.error || action.error}</Notice>

      <div className="grid gap-4 sm:grid-cols-2">
        {[["ID photo", photos.id], ["Selfie", photos.selfie]].map(([label, url]) => (
          <figure key={label}>
            <figcaption className="mb-1 text-sm font-medium">{label}</figcaption>
            <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-md border border-line bg-paper text-sm text-muted">
              {url ? <img src={url} alt={`${label} of ${student.full_name}`} className="h-full w-full object-contain" /> : "Loading photo..."}
            </div>
          </figure>
        ))}
      </div>

      {rejecting ? (
        <div className="space-y-3 border-t border-line pt-4">
          <div>
            <label htmlFor="reason" className="label">Reason (optional, sent to the student)</label>
            <textarea id="reason" rows={2} maxLength={200} className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="For example: the ID photo is too blurry to read." />
          </div>
          <p className="help">Rejecting deletes both photos and the registration. The student can register again.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-danger" disabled={action.busy} onClick={() => finish(() => api.rejectUser(student.id, reason.trim()), `${student.full_name} was rejected.`)}>
              Confirm rejection
            </button>
            <button type="button" className="btn btn-secondary" disabled={action.busy} onClick={() => setRejecting(false)}>Cancel</button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2 border-t border-line pt-4">
          <button type="button" className="btn btn-primary" disabled={action.busy} onClick={() => finish(() => api.approveUser(student.id), `${student.full_name} was approved.`)}>
            Approve
          </button>
          <button type="button" className="btn btn-danger" disabled={action.busy} onClick={() => setRejecting(true)}>Reject</button>
        </div>
      )}
    </div>
  );
}

export default function PendingStudents() {
  const [tab, setTab] = useState("pending"); // "pending" or "approved"
  const [search, setSearch] = useState("");
  const [year, setYear] = useState("");
  const [notice, setNotice] = useState("");
  const [reviewing, setReviewing] = useState(null); // the student in the Review popup
  const [editing, setEditing] = useState(null); // the student in the Edit popup
  const [removing, setRemoving] = useState(null); // the student in the Remove popup
  const remove = useAction();

  const list = useLoad(() => api.listUsers({ status: tab }), [tab]);

  const students = (list.data?.users || []).filter((student) => {
    const text = search.trim().toLowerCase();
    const matchesText = !text || student.full_name.toLowerCase().includes(text) || student.student_id.toLowerCase().includes(text);
    return matchesText && (!year || String(student.year_level) === year);
  });

  function switchTab(next) {
    setTab(next);
    setSearch("");
    setYear("");
    setNotice("");
  }

  function reviewDone(message) {
    setReviewing(null);
    setNotice(message);
    list.reload();
  }

  function editDone(message) {
    setEditing(null);
    setNotice(message);
    list.reload();
  }

  async function confirmRemove() {
    if (await remove.run(() => api.removeUser(removing.id))) {
      setNotice(`${removing.full_name} was removed.`);
      setRemoving(null);
      list.reload();
    }
  }

  return (
    <div className="page">
      <h1 className="page-title">Students</h1>

      <div className="mt-6 flex gap-2" role="tablist" aria-label="Student lists">
        {[["pending", "Waiting for approval"], ["approved", "Approved"]].map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => switchTab(key)} className={`btn btn-sm ${tab === key ? "btn-primary" : "btn-secondary"}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-2">
        <Notice type="ok">{notice}</Notice>
        <Notice>{list.error}</Notice>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <input className="input" type="search" placeholder="Search by name or student ID" aria-label="Search students" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input" aria-label="Filter by year level" value={year} onChange={(e) => setYear(e.target.value)}>
          <option value="">All year levels</option>
          {[1, 2, 3, 4].map((y) => <option key={y} value={y}>{yearLabel(y)}</option>)}
        </select>
      </div>

      <div className="card mt-4 overflow-x-auto">
        {list.loading ? (
          <p className="p-6 text-muted" role="status">Loading students...</p>
        ) : students.length === 0 ? (
          <p className="p-6 text-muted">
            {list.data?.users.length ? "No students match these filters." : tab === "pending" ? "No one is waiting for approval." : "No approved students yet."}
          </p>
        ) : (
          <table className="table-stack w-full">
            <thead>
              <tr>
                <th className="th">Student</th>
                <th className="th">Year level</th>
                <th className="th">Email</th>
                <th className="th">Registered</th>
                <th className="th"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student.id}>
                  <td className="td"><StudentCell name={student.full_name} studentId={student.student_id} avatarUrl={student.avatar_url} /></td>
                  <td className="td whitespace-nowrap" data-label="Year level">{yearLabel(student.year_level)}</td>
                  <td className="td break-all" data-label="Email">{student.email}</td>
                  <td className="td whitespace-nowrap" data-label="Registered">{formatDate(student.created_at)}</td>
                  <td className="td text-right">
                    {tab === "pending" ? (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => setReviewing(student)}>Review</button>
                    ) : (
                      <div className="flex flex-wrap justify-end gap-2">
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(student)}>Edit</button>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => setRemoving(student)}>Remove</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={Boolean(reviewing)} onClose={() => setReviewing(null)} title="Review registration" wide>
        {reviewing && <ReviewBody key={reviewing.id} student={reviewing} onDone={reviewDone} />}
      </Modal>

      <EditStudentModal student={editing} onClose={() => setEditing(null)} onSaved={editDone} />

      <ConfirmModal open={Boolean(removing)} title="Remove student" confirmLabel="Remove student" busy={remove.busy} error={remove.error} onConfirm={confirmRemove} onClose={() => setRemoving(null)}>
        <p>Remove <strong>{removing?.full_name}</strong>? Their account and all of their attendance records will be deleted.</p>
      </ConfirmModal>
    </div>
  );
}
