import { useState } from "react";
import { api } from "../lib/api";
import { yearLabel } from "../lib/format";
import { useAction } from "../lib/useAction";
import { useLoad } from "../lib/useLoad";
import Notice from "../components/Notice";
import PasswordInput from "../components/PasswordInput";

function EmailForm({ user, onSaved }) {
  const [email, setEmail] = useState(user.email);
  const [password, setPassword] = useState("");
  const save = useAction();

  async function handleSubmit(event) {
    event.preventDefault();
    if (await save.run(() => api.changeEmail(email.trim(), password))) {
      setPassword("");
      onSaved("Email updated.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card mt-6 space-y-4 p-5 sm:p-6">
      <h2 className="text-lg font-semibold">Email</h2>
      <Notice>{save.error}</Notice>
      <div>
        <label htmlFor="email" className="label">Email address</label>
        <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={100} autoComplete="email" required />
      </div>
      <div>
        <label htmlFor="email_password" className="label">Current password</label>
        <PasswordInput id="email_password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        <p className="help">We ask for your password to make sure it is really you.</p>
      </div>
      <button type="submit" className="btn btn-primary" disabled={save.busy}>{save.busy ? "Saving..." : "Save email"}</button>
    </form>
  );
}

function PasswordForm({ onSaved }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [formError, setFormError] = useState("");
  const save = useAction();

  async function handleSubmit(event) {
    event.preventDefault();
    if (next.length < 8) return setFormError("New password must be at least 8 characters.");
    if (next !== confirm) return setFormError("The two new passwords do not match.");
    setFormError("");

    if (await save.run(() => api.changePassword(current, next))) {
      setCurrent("");
      setNext("");
      setConfirm("");
      onSaved("Password changed.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card mt-6 space-y-4 p-5 sm:p-6">
      <h2 className="text-lg font-semibold">Change password</h2>
      <Notice>{formError || save.error}</Notice>
      <div>
        <label htmlFor="current_password" className="label">Current password</label>
        <PasswordInput id="current_password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" required />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="new_password" className="label">New password</label>
          <PasswordInput id="new_password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" required />
          <p className="help">At least 8 characters.</p>
        </div>
        <div>
          <label htmlFor="confirm_password" className="label">Confirm new password</label>
          <PasswordInput id="confirm_password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required />
        </div>
      </div>
      <button type="submit" className="btn btn-primary" disabled={save.busy}>{save.busy ? "Saving..." : "Change password"}</button>
    </form>
  );
}

export default function Profile() {
  const me = useLoad(api.me);
  const [notice, setNotice] = useState("");
  const user = me.data?.user;

  function saved(message) {
    setNotice(message);
    me.reload();
  }

  return (
    <div className="page max-w-2xl">
      <h1 className="page-title">My profile</h1>
      <div className="mt-4 space-y-2">
        <Notice type="ok">{notice}</Notice>
        <Notice>{me.error}</Notice>
      </div>

      {!user ? (
        <p className="mt-6 text-muted" role="status">{me.error ? "Could not load your profile." : "Loading..."}</p>
      ) : (
        <>
          <div className="card mt-6 p-5 sm:p-6">
            <dl className="grid gap-4 sm:grid-cols-3">
              <div>
                <dt className="label">Name</dt>
                <dd>{user.full_name}</dd>
              </div>
              <div>
                <dt className="label">{user.role === "admin" ? "Username" : "Student ID"}</dt>
                <dd>{user.student_id}</dd>
              </div>
              {user.year_level && (
                <div>
                  <dt className="label">Year level</dt>
                  <dd>{yearLabel(user.year_level)}</dd>
                </div>
              )}
            </dl>
            {user.role === "student" && (
              <p className="help mt-4">To fix your name, student ID, or year level, ask the department admin.</p>
            )}
          </div>

          <EmailForm user={user} onSaved={saved} />
          <PasswordForm onSaved={saved} />
        </>
      )}
    </div>
  );
}
