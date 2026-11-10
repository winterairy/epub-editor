import { useRef, useState, type SetStateAction } from "react";
import { saveWorkspace, type Workspace } from "./workspace-storage";

export function useWorkspace(initial: () => Workspace) {
  const [workspace, setWorkspace] = useState(initial);
  const current = useRef(workspace);
  const locked = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const revision = useRef(0);
  const commits = useRef<Promise<unknown>>(Promise.resolve());
  const pendingCommits = useRef(0);
  const [isBusy, setBusy] = useState(false);
  const [isSaving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  async function persist(snapshot: Workspace, token: number): Promise<boolean> {
    try {
      await saveWorkspace(snapshot);
      if (token === revision.current) { setError(false); setSaving(false); }
      return true;
    } catch {
      if (token === revision.current) { setError(true); setSaving(false); }
      return false;
    }
  }

  function update(recipe: (state: Workspace) => Workspace) {
    if (locked.current) return;
    current.current = recipe(current.current);
    setWorkspace(current.current);
    const token = ++revision.current;
    if (timer.current) clearTimeout(timer.current);
    setSaving(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      void persist(current.current, token);
    }, 250);
  }

  // Trash mutations become visible only after the complete snapshot is durable.
  function commit(recipe: (state: Workspace) => Workspace): Promise<boolean> {
    pendingCommits.current++;
    locked.current = true;
    setBusy(true);
    ++revision.current;
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    setSaving(true);
    const operation = commits.current.then(async () => {
      const token = ++revision.current;
      try {
        const next = recipe(current.current);
        if (!await persist(next, token)) return false;
        current.current = next;
        setWorkspace(next);
        return true;
      } finally {
        if (--pendingCommits.current === 0) {
          locked.current = false;
          setBusy(false);
        }
      }
    });
    commits.current = operation.catch(() => {});
    return operation;
  }

  function field<Key extends keyof Workspace>(key: Key) {
    return (value: SetStateAction<Workspace[Key]>) => update((state) => ({
      ...state,
      [key]: typeof value === "function" ? (value as (previous: Workspace[Key]) => Workspace[Key])(state[key]) : value,
    }));
  }

  return {
    workspace, commit, isBusy, isSaving, error, retry: () => commit((state) => state),
    setDocs: field("docs"), setBook: field("book"),
    setOrder: field("order"), setStructureDirty: field("structureDirty"),
  };
}
