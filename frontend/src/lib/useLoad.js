import { useCallback, useEffect, useState } from "react";

// Loads data when a page opens, and again whenever `deps` change.
//
//   const { data, error, loading, reload } = useLoad(api.listSessions);
//
// - `reload()` fetches again quietly (no loading flash), e.g. after saving something.
// - `every` (milliseconds) reloads on a timer, e.g. to show new scans as they happen.
// - If a reload fails, the old data stays on screen and `error` explains why.
export function useLoad(load, deps = [], every = 0) {
  const [state, setState] = useState({ key: null, data: null, error: "" });
  const [version, setVersion] = useState(0);
  const key = JSON.stringify(deps);

  useEffect(() => {
    let active = true;
    load()
      .then((data) => active && setState({ key, data, error: "" }))
      .catch((error) =>
        active && setState((previous) => ({ key, data: previous.key === key ? previous.data : null, error: error.message })),
      );
    return () => {
      active = false;
    };
    // `load` is a new function on every render, so only `key` and `version` decide when to fetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version]);

  const reload = useCallback(() => setVersion((n) => n + 1), []);

  useEffect(() => {
    if (!every) return undefined;
    const timer = setInterval(reload, every);
    return () => clearInterval(timer);
  }, [every, reload]);

  const current = state.key === key;
  return { data: current ? state.data : null, error: current ? state.error : "", loading: !current, reload };
}
