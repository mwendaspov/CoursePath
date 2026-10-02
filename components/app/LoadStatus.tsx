"use client";

import { useEffect, useSyncExternalStore } from "react";

// One persistent role="status" line per page: it reads "Loading your
// dashboard" while the skeleton shows, then "Dashboard loaded" once the
// content mounts <Loaded />. Keeping the same live region means screen
// readers hear the change.

const loaded = new Set<string>();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function LoadStatus({ id, loading, done }: { id: string; loading: string; done: string }) {
  const isLoaded = useSyncExternalStore(
    subscribe,
    () => loaded.has(id),
    () => false,
  );
  return (
    <p role="status" className="sr-only">
      {isLoaded ? done : loading}
    </p>
  );
}

export function Loaded({ id }: { id: string }) {
  useEffect(() => {
    loaded.add(id);
    emit();
    return () => {
      loaded.delete(id);
      emit();
    };
  }, [id]);
  return null;
}
