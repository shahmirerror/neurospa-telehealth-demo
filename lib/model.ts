import {
  format,
  addDays,
  parseISO,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
} from "date-fns";
import { fromZonedTime } from "date-fns-tz";

export const CA = "America/Los_Angeles";
export const types = [
  {
    title: "Initial Virtual Neurology Consultation",
    short: "Initial consultation",
    detail:
      "Meet with Dr. Elahi by video to discuss your concerns and next steps.",
  },
  {
    title: "Second Opinion Consultation",
    short: "Second opinion",
    detail: "Get a fresh perspective on a diagnosis or treatment plan.",
  },
  {
    title: "Follow-up Consultation",
    short: "Follow-up",
    detail:
      "Reconnect with Dr. Elahi to review progress and discuss your care.",
  },
];
export const patients = [
  ["Avery", "Ellis", "United States", "America/New_York"],
  ["Samira", "Lane", "United Kingdom", "Europe/London"],
  ["Kai", "Morgan", "Australia", "Australia/Sydney"],
  ["Alex", "Ren", "United States", CA],
  ["Clara", "James", "Canada", "America/Toronto"],
  ["Ellis", "Bennett", "United States", "America/Chicago"],
  ["Ravi", "Stone", "India", "Asia/Kolkata"],
  ["Nora", "Dale", "United States", CA],
  ["Gabriel", "West", "France", "Europe/Paris"],
  ["Noel", "Brooks", "Japan", "Asia/Tokyo"],
  ["Jules", "Ng", "United States", CA],
  ["Amira", "Grey", "United Arab Emirates", "Asia/Dubai"],
].map(([first, last, country, zone], i) => ({
  first,
  last,
  country,
  zone,
  name: first + " " + last,
  email: first.toLowerCase() + "." + last.toLowerCase() + "@example.com",
  phone: "+1 949-555-01" + String(i).padStart(2, "0"),
  patient: i % 2 ? "Returning" : "New",
}));
export const statuses = [
  "Confirmed",
  "Pending",
  "Completed",
  "Cancelled",
  "No-show",
] as const;
export type Status = (typeof statuses)[number];
export type Visit = {
  id: string;
  at: number;
  minutes: number;
  zone: string;
  kind: number;
  profile: number;
  method: string;
  consent: boolean;
  status: Status;
  created: number;
  mine: boolean;
};
export const defaults = {
  zone: CA,
  days: [1, 2, 3, 4, 5],
  open: 540,
  close: 1020,
  lunch: 720,
  resume: 780,
  durations: [60, 60, 30],
  buffer: 15,
  max: 6,
  notice: 2,
  blocks: [] as string[],
  vacation: [] as string[],
  email: true,
  sms: true,
  intervals: [24, 1],
  cancel: 0,
  approval: false,
  enabled: [0, 1, 2],
};
export type Settings = typeof defaults;
export type Data = {
  settings: Settings;
  visits: Visit[];
  history: { id: string; action: string; time: number }[];
};
export function dateKey(date: Date) {
  return format(date, "yyyy-MM-dd");
}
export function day(at: number, z: string) {
  return fmt(
    at,
    z,
    { year: "numeric", month: "2-digit", day: "2-digit" },
    "sv-SE",
  );
}
const formats = new Map<string, Intl.DateTimeFormat>();
export function fmt(
  at: number,
  z: string,
  opts: Intl.DateTimeFormatOptions,
  locale = "en-US",
) {
  const key = locale + z + JSON.stringify(opts);
  if (!formats.has(key))
    formats.set(key, new Intl.DateTimeFormat(locale, { ...opts, timeZone: z }));
  return formats.get(key)!.format(at);
}
export const pretty = (key: string, pattern = "EEEE, MMMM d, yyyy") =>
  format(parseISO(key), pattern);
export const offset = (key: string, days: number) =>
  dateKey(addDays(parseISO(key), days));
export function monthCells(key: string) {
  const d = parseISO(key);
  return eachDayOfInterval({
    start: startOfWeek(startOfMonth(d)),
    end: endOfWeek(endOfMonth(d)),
  }).map(dateKey);
}
export const time = (at: number, z: string, h24 = false) =>
  fmt(at, z, {
    hour: h24 ? "2-digit" : "numeric",
    minute: "2-digit",
    hourCycle: h24 ? "h23" : "h12",
  });
export const stamp = (at: number, z: string) =>
  pretty(day(at, z), "EEE, MMM d") + " · " + time(at, z);
export const hhmm = (minute: number) =>
  [Math.floor(minute / 60), minute % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
export const instant = (key: string, minute: number, z: string) =>
  fromZonedTime(key + "T" + hhmm(minute) + ":00", z).getTime();
export const active = (v: Visit) =>
  v.status === "Pending" || v.status === "Confirmed";
export const zones = (z: string) =>
  Array.from(
    new Set([
      z,
      CA,
      "America/New_York",
      "Europe/London",
      "Asia/Dubai",
      "Asia/Kolkata",
      "Australia/Sydney",
      "UTC",
      ...Intl.supportedValuesOf("timeZone"),
    ]),
  );
export function reminders(v: Visit, s: Settings) {
  const channels = [
    s.email && v.method !== "SMS" ? "Email" : "",
    s.sms && v.method !== "Email" ? "SMS" : "",
  ]
    .filter(Boolean)
    .join(" + ");
  return active(v) && channels
    ? s.intervals
        .map((hours) => ({ hours, at: v.at - hours * 3600000, channels }))
        .filter((r) => r.at > v.created)
    : [];
}
export function availability(
  data: Data,
  minutes: number,
  now: number,
  omit?: string,
) {
  const { settings: s } = data,
    start = day(now, s.zone),
    open: number[] = [],
    full: string[] = [];
  const byDay = Object.groupBy(
    data.visits.filter((v) => v.id !== omit && v.status !== "Cancelled"),
    (v) => day(v.at, s.zone),
  );
  for (let i = 0; i < 60; i++) {
    const d = offset(start, i);
    if (
      !s.days.includes(parseISO(d).getDay()) ||
      s.blocks.includes(d) ||
      s.vacation.includes(d)
    )
      continue;
    const visits = byDay[d] || [],
      before = open.length;
    if (visits.length < s.max) {
      for (const [begin, end] of [
        [s.open, s.lunch],
        [s.resume, s.close],
      ]) {
        for (let m = begin; m + minutes <= end; m += minutes + s.buffer) {
          const at = instant(d, m, s.zone);
          if (
            at <= now + s.notice * 3600000 ||
            visits.some(
              (v) =>
                at < v.at + (v.minutes + s.buffer) * 60000 &&
                at + (minutes + s.buffer) * 60000 > v.at,
            )
          )
            continue;
          open.push(at);
        }
      }
    }
    if (before === open.length && visits.length) full.push(d);
  }
  return { open, full };
}
export function seed(now: number): Data {
  const visits: Visit[] = [],
    start = day(now, CA);
  let count = 0;
  for (let i = -12; i <= 23; i++) {
    const d = offset(start, i);
    if ([0, 6].includes(parseISO(d).getDay())) continue;
    const slots = [540, 615, 780, 855, 930];
    const indices =
      i < 0
        ? [0, 1, 2, 4]
        : i === 0
          ? [0, 1, 3]
          : count === 3
            ? [0, 1, 2, 3, 4]
            : count % 3 === 1
              ? [0, 3]
              : count % 3 === 2
                ? [1, 4]
                : [2];
    if (i > 0) count++;
    for (const idx of indices) {
      const n = visits.length,
        profile = (n * 5 + 2) % patients.length,
        kind = n % 3,
        at = instant(d, slots[idx], CA);
      const status: Status =
        at < now
          ? n % 11 === 0
            ? "Cancelled"
            : n % 9 === 0
              ? "No-show"
              : "Completed"
          : n % 4 === 1
            ? "Pending"
            : n % 10 === 0 && count !== 4
              ? "Cancelled"
              : "Confirmed";
      visits.push({
        id: "NS-" + (16342 + n),
        at,
        minutes: defaults.durations[kind],
        profile,
        method: n % 2 ? "Email" : "Email + SMS",
        zone: patients[profile].zone,
        kind,
        consent: status !== "Pending" || n % 3 !== 0,
        status,
        mine: false,
        created: Math.min(at - 3 * 86400000, now - ((n * 37) % 311) * 60000),
      });
    }
  }
  const history = [...visits]
    .sort((a, b) => b.created - a.created)
    .slice(0, 6)
    .map((v) => ({ id: v.id, action: "Requested", time: v.created }));
  return { visits, settings: defaults, history };
}
