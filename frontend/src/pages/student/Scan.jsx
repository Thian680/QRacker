import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import { formatDateTime } from "../../lib/format";
import QRScanner from "../../components/QRScanner";
import StatusBadge from "../../components/StatusBadge";

export default function Scan() {
  const [phase, setPhase] = useState("scanning"); // "scanning", "submitting", or "result"
  const [result, setResult] = useState(null); // { ok, message, attendance }
  const [code, setCode] = useState("");
  const busy = useRef(false);

  // Called by the camera (with the QR text) or by the "type the code" form.
  async function checkIn(text) {
    const value = text.trim();
    if (!value || busy.current) return;
    busy.current = true; // the camera can report the same QR many times in a row
    setPhase("submitting");

    try {
      const data = await api.scan(value);
      setResult({ ok: true, message: data.message, attendance: data.attendance });
    } catch (error) {
      setResult({ ok: false, message: error.message });
    }
    setPhase("result");
    busy.current = false;
  }

  function scanAgain() {
    setResult(null);
    setCode("");
    setPhase("scanning");
  }

  return (
    <div className="page max-w-lg">
      <h1 className="page-title">Scan attendance</h1>

      {phase === "scanning" && (
        <div className="mt-6 space-y-6">
          <p className="text-muted">Point your camera at the QR code your class is showing.</p>
          <QRScanner onScan={checkIn} />

          <form
            onSubmit={(event) => {
              event.preventDefault();
              checkIn(code);
            }}
            className="card space-y-3 p-4"
          >
            <label htmlFor="code" className="label">No camera? Type the session code instead</label>
            <input
              id="code"
              className="input font-mono uppercase tracking-widest"
              placeholder="e.g. K7M2-9QXA"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
            />
            <button type="submit" className="btn btn-secondary" disabled={!code.trim()}>Check in with code</button>
          </form>
        </div>
      )}

      {phase === "submitting" && <p className="mt-6 text-muted" role="status">Checking you in...</p>}

      {phase === "result" && result && (
        <div className="card mt-6 space-y-4 p-6" role="status">
          {result.ok ? (
            <>
              <StatusBadge status={result.attendance.status} />
              <h2 className="text-xl font-bold">{result.message}</h2>
              <p className="text-muted">
                {result.attendance.session_title}, checked in {formatDateTime(result.attendance.scanned_at)}.
              </p>
              <div className="flex flex-wrap gap-2">
                <Link to="/student/history" className="btn btn-primary">See my history</Link>
                <Link to="/student" className="btn btn-secondary">Back to dashboard</Link>
              </div>
            </>
          ) : (
            <>
              <p className="alert-error" role="alert">{result.message}</p>
              <button type="button" className="btn btn-primary" onClick={scanAgain}>Try again</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
