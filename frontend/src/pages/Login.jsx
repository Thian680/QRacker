import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useAction } from "../lib/useAction";
import Notice from "../components/Notice";
import PasswordInput from "../components/PasswordInput";

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const submit = useAction();

  if (user) return <Navigate to={`/${user.role}`} replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    let loggedIn;
    const ok = await submit.run(async () => {
      loggedIn = await login(identifier.trim(), password);
    });
    if (ok) navigate(`/${loggedIn.role}`, { replace: true });
  }

  return (
    <div className="page max-w-md">
      <h1 className="page-title">Log in</h1>
      <form onSubmit={handleSubmit} className="card mt-6 space-y-4 p-5 sm:p-6" noValidate>
        <Notice>{submit.error}</Notice>
        <div>
          <label htmlFor="identifier" className="label">Student ID or email</label>
          <input
            id="identifier"
            className="input"
            placeholder="Student ID number or email"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            autoComplete="username"
          />
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <PasswordInput
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </div>
        <button type="submit" className="btn btn-primary w-full" disabled={submit.busy || !identifier || !password}>
          {submit.busy ? "Logging in..." : "Log in"}
        </button>
      </form>
      <p className="mt-4 text-sm text-muted">
        New student? <Link to="/register" className="font-semibold text-brand underline">Create an account</Link>
      </p>
    </div>
  );
}
