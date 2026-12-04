import { useCallback, useEffect, useRef, useState } from 'react';
import { useStore } from '../app/store';

const DRAFT_DEBOUNCE_MS = 500;

/**
 * Text fields saved under `storageKey` in the store's drafts, one file key per field
 * (`notes:<i>`, `story:<i>`). Local state updates at once; the store write waits 500ms after the
 * last keystroke and is flushed on unmount, so nothing typed is lost when the page changes.
 */
export function useDraftTexts(storageKey: string, keys: string[]): [Record<string, string>, (key: string, value: string) => void] {
  const setDraft = useStore((s) => s.setDraft);
  const [texts, setTexts] = useState<Record<string, string>>(() => {
    const saved = useStore.getState().drafts[storageKey] ?? {};
    return Object.fromEntries(keys.map((k) => [k, saved[k] ?? '']));
  });
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const pending = useRef(new Map<string, string>());

  const flush = useCallback(
    (key: string) => {
      clearTimeout(timers.current.get(key));
      timers.current.delete(key);
      const value = pending.current.get(key);
      if (value !== undefined) setDraft(storageKey, key, value);
      pending.current.delete(key);
    },
    [storageKey, setDraft],
  );

  useEffect(
    () => () => {
      for (const key of [...pending.current.keys()]) flush(key);
    },
    [flush],
  );

  const write = useCallback(
    (key: string, value: string) => {
      setTexts((t) => ({ ...t, [key]: value }));
      pending.current.set(key, value);
      clearTimeout(timers.current.get(key));
      timers.current.set(
        key,
        setTimeout(() => flush(key), DRAFT_DEBOUNCE_MS),
      );
    },
    [flush],
  );

  return [texts, write];
}

/** Rubric ticks, saved at once under `fileKey` (default `rubric`) as a JSON array of point ids. */
export function useRubricTicks(storageKey: string, fileKey = 'rubric'): [Set<string>, (id: string, on: boolean) => void] {
  const setDraft = useStore((s) => s.setDraft);
  const [ticks, setTicks] = useState<Set<string>>(() => {
    const raw = useStore.getState().drafts[storageKey]?.[fileKey];
    try {
      const ids: unknown = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(ids) ? ids.filter((x): x is string => typeof x === 'string') : []);
    } catch {
      return new Set();
    }
  });
  const current = useRef(ticks);
  current.current = ticks;
  const toggle = useCallback(
    (id: string, on: boolean) => {
      const next = new Set(current.current);
      if (on) next.add(id);
      else next.delete(id);
      current.current = next;
      setTicks(next);
      setDraft(storageKey, fileKey, JSON.stringify([...next]));
    },
    [storageKey, fileKey, setDraft],
  );
  return [ticks, toggle];
}

export const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
