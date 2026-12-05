import { useState } from "react";
import { api } from "../lib/api";
import { yearLabel } from "../lib/format";
import { isValidStudentId, STUDENT_ID_EXAMPLE } from "../lib/studentId";
import { useAction } from "../lib/useAction";
import Modal from "./Modal";
import Notice from "./Notice";

function EditForm({ student, onSaved, onCancel }) {
  const [form, setForm] = useState({
    last_name: student.last_name || "",
    first_name: student.first_name || "",
    student_id: student.student_id,
    year_level: String(student.year_level ?? ""),
    email: student.email,
  });
  const [formError, setFormError] = useState("");
  const save = useAction();
  const set = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    if (!isValidStudentId(form.student_id)) {
      return setFormError("Student ID must look like ESU-PAGA-1234-12345 or 1234-12345.");
    }
    setFormError("");

    const body = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim()]));
    if (await save.run(() => api.updateUser(student.id, body))) onSaved("Student updated.");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Notice>{formError || save.error}</Notice>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="edit_last_name" className="label">Surname</label>
          <input id="edit_last_name" className="input" value={form.last_name} onChange={set("last_name")} maxLength={60} required />
        </div>
        <div>
          <label htmlFor="edit_first_name" className="label">Given name(s)</label>
          <input id="edit_first_name" className="input" value={form.first_name} onChange={set("first_name")} maxLength={80} required />
        </div>
        <div>
          <label htmlFor="edit_student_id" className="label">Student ID number</label>
          <input id="edit_student_id" className="input" placeholder={STUDENT_ID_EXAMPLE} value={form.student_id} onChange={set("student_id")} maxLength={25} required />
        </div>
        <div>
          <label htmlFor="edit_year_level" className="label">Year level</label>
          <select id="edit_year_level" className="input" value={form.year_level} onChange={set("year_level")} required>
            <option value="" disabled>Choose year level</option>
            {[1, 2, 3, 4].map((year) => (
              <option key={year} value={year}>{yearLabel(year)}</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="edit_email" className="label">Email</label>
          <input id="edit_email" type="email" className="input" value={form.email} onChange={set("email")} maxLength={100} required />
        </div>
      </div>
      <div className="flex gap-2">
        <button type="submit" className="btn btn-primary" disabled={save.busy}>{save.busy ? "Saving..." : "Save changes"}</button>
        <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

// `student` is the student being edited, or null when closed.
export default function EditStudentModal({ student, onSaved, onClose }) {
  return (
    <Modal open={Boolean(student)} onClose={onClose} title="Edit student">
      {student && <EditForm key={student.id} student={student} onSaved={onSaved} onCancel={onClose} />}
    </Modal>
  );
}
