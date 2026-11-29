import { useState } from "react";

// Runs a button action (save, approve, delete...) and tracks `busy` and `error` for you.
//
//   const save = useAction();
//   const ok = await save.run(() => api.createSession(form));   // true if it worked
//   <button disabled={save.busy}>...   {save.error}
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(action) {
    setBusy(true);
    setError("");
    try {
      await action();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, run };
}
