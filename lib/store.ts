"use client";
import { create } from "zustand";
import {
  seed,
  defaults,
  availability,
  type Visit,
  type Data,
  type Settings,
  CA,
} from "./model";

const KEY = "neurospa.demo.1";
type Store = Data & {
  now: number;
  local: string;
  ready: boolean;
  temporary: boolean;
  save: (visit: Visit, action: string) => boolean;
  configure: (patch: Partial<Settings>) => void;
  reset: () => void;
};
function read(): Data | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "null");
  } catch {
    return null;
  }
}
function persist(data: Data) {
  let temporary = false;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    temporary = true;
  }
  useDemo.setState({ ...data, temporary, now: Date.now(), ready: true });
}
export const useDemo = create<Store>((set, get) => ({
  ready: false,
  temporary: false,
  local: CA,
  now: 0,
  visits: [],
  settings: defaults,
  history: [],
  save: (visit, action) => {
    const { settings, visits, history } = get(),
      old = visits.find((v) => v.id === visit.id);
    if (
      (!old || visit.at !== old.at) &&
      !availability(get(), visit.minutes, Date.now(), visit.id).open.includes(
        visit.at,
      )
    )
      return false;
    persist({
      settings,
      visits: [visit, ...visits.filter((v) => v.id !== visit.id)],
      history: [{ id: visit.id, action, time: Date.now() }, ...history].slice(
        0,
        40,
      ),
    });
    return true;
  },
  configure: (patch) => {
    const { settings, visits, history } = get();
    persist({ settings: { ...settings, ...patch }, visits, history });
  },
  reset: () => persist(seed(Date.now())),
}));
export function initialize() {
  useDemo.setState({
    local: Intl.DateTimeFormat().resolvedOptions().timeZone || CA,
  });
  if (!useDemo.getState().ready) persist(read() || seed(Date.now()));
  const sync = (e: StorageEvent) => {
    if (e.key === KEY && e.newValue)
      useDemo.setState({ ...JSON.parse(e.newValue), now: Date.now() });
  };
  window.addEventListener("storage", sync);
  const timer = setInterval(() => useDemo.setState({ now: Date.now() }), 60000);
  return () => {
    window.removeEventListener("storage", sync);
    clearInterval(timer);
  };
}
