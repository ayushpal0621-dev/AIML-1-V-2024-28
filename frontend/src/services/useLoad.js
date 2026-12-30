import { useCallback, useEffect, useState } from 'react';

// Loads data from the API and tracks loading and error states.
// It reloads whenever a value in "deps" changes and ignores outdated replies.
export default function useLoad(loader, deps) {
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    let active = true;
    setState((old) => ({ ...old, loading: true, error: '' }));
    loader()
      .then((data) => active && setState({ data, loading: false, error: '' }))
      .catch((e) => active && setState({ data: null, loading: false, error: e.message }));
    return () => {
      active = false;
    };
  }, [...deps, attempt]);

  return { ...state, reload };
}
