import { useCallback, useEffect, useRef, useState } from 'react';

export function useRemote(loader, dependencies = []) {
  const latest = useRef(loader);
  latest.current = loader;
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((value) => value + 1), []);
  const updateData = useCallback(
    (updater) => setState((previous) => ({ ...previous, data: updater(previous.data) })),
    [],
  );
  useEffect(() => {
    let active = true;
    setState((previous) => ({ ...previous, loading: true, error: null }));
    Promise.resolve()
      .then(() => latest.current())
      .then((data) => {
        if (active) setState({ data, loading: false, error: null });
      })
      .catch((error) => {
        if (active) setState({ data: null, loading: false, error });
      });
    return () => {
      active = false;
    };
  }, [...dependencies, version]);
  return { ...state, reload, updateData };
}
