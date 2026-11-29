// A short message box: green for "it worked", red for "something went wrong". Shows nothing if empty.
export default function Notice({ type = "error", children }) {
  if (!children) return null;
  const ok = type === "ok";
  return (
    <p className={ok ? "alert-ok" : "alert-error"} role={ok ? "status" : "alert"}>
      {children}
    </p>
  );
}
