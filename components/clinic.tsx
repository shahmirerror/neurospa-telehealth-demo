"use client";
import { useState, ReactNode } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Plus,
  ArrowUpDown,
  CalendarCheck,
  Globe2,
  Clock3,
  CalendarDays,
  ClipboardCheck,
  CalendarX,
  CheckCircle2,
  CalendarPlus,
} from "lucide-react";
import { addMonths, startOfWeek, parseISO, startOfMonth } from "date-fns";
import {
  day,
  dateKey,
  pretty,
  time,
  stamp,
  active,
  reminders,
  types,
  patients,
  Visit,
  statuses,
  offset,
  monthCells,
} from "@/lib/model";
import { useDemo } from "@/lib/store";
import { Badge, Empty, Modal } from "./ui";
import { Picker, useSlots, week } from "./picker";
import { VisitDrawer } from "./visit";
export function Clinic({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const { settings, now } = useDemo();
  return (
    <main className="clinic stack">
      <div className="between flex-wrap gap-4">
        <div>
          <h1>{title}</h1>
          <p className="mt-2 text-sm">
            Simulated data ·{" "}
            {pretty(day(now, settings.zone), "EEE, MMM d, yyyy")} ·{" "}
            {settings.zone.replaceAll("_", " ")}
          </p>
        </div>
        {action}
      </div>
      {children}
    </main>
  );
}
export function Dashboard() {
  const { visits, history, settings: s, now } = useDemo(),
    z = s.zone,
    today = day(now, z);
  const [range, setRange] = useState(30),
    [id, view] = useState("");
  const scope = (at: number) =>
    day(at, z) >= offset(today, -range + 1) &&
    day(at, z) <= offset(today, range - 1);
  const data = visits.filter((v) => scope(v.at));
  const upcoming = data
    .filter((v) => active(v) && v.at > now)
    .sort((a, b) => a.at - b.at);
  const { open } = useSlots(s.durations[s.enabled[0] ?? 0], z);
  const count = (test: (v: Visit) => boolean) => data.filter(test).length;
  const metrics = [
    [
      "Today",
      count((v) => day(v.at, z) === today && v.status !== "Cancelled"),
      CalendarDays,
    ],
    ["Upcoming", upcoming.length, CalendarCheck],
    ["Pending", count((v) => v.status === "Pending"), Clock3],
    ["Completed", count((v) => v.status === "Completed"), CheckCircle2],
    ["Cancelled", count((v) => v.status === "Cancelled"), CalendarX],
    [
      "Open slots",
      s.enabled.length ? open.filter(scope).length : 0,
      CalendarPlus,
    ],
    [
      "International",
      count((v) => patients[v.profile].country !== "United States"),
      Globe2,
    ],
    [
      "Consent complete",
      count((v) => v.consent) + "/" + data.length,
      ClipboardCheck,
    ],
  ] as const;
  const monday = dateKey(startOfWeek(parseISO(today), { weekStartsOn: 1 }));
  const days = Array.from({ length: 7 }, (_, i) => offset(monday, i));
  const values = days.map((d) =>
    count((v) => day(v.at, z) === d && v.status !== "Cancelled"),
  );
  const notices = upcoming
    .flatMap((v) => reminders(v, s).map((r) => ({ ...r, v })))
    .filter((r) => r.at > now)
    .sort((a, b) => a.at - b.at);
  const zones = Object.entries(Object.groupBy(data, (v) => v.zone)).sort(
    (a, b) => b[1]!.length - a[1]!.length,
  );
  function meter(label: string, n: number) {
    return (
      <div className="meter" key={label}>
        <div className="between">
          <span>{label.replaceAll("_", " ")}</span>
          <strong>{n}</strong>
        </div>
        <div>
          <i style={{ width: (n * 100) / Math.max(1, data.length) + "%" }} />
        </div>
      </div>
    );
  }
  return (
    <Clinic
      title="Clinic overview"
      action={
        <select
          aria-label="Date range"
          value={range}
          onChange={(e) => setRange(+e.target.value)}
        >
          {[7, 14, 30, 60].map((n) => (
            <option value={n} key={n}>
              Past & next {n} days
            </option>
          ))}
        </select>
      }
    >
      <div className="metrics">
        {metrics.map(([label, n, Icon]) => (
          <div key={label} className="panel">
            <div className="between">
              {label}
              <Icon size={19} />
            </div>
            <b>{n}</b>
          </div>
        ))}
      </div>
      <small>
        Open slots for {types[s.enabled[0] ?? 0].short.toLowerCase()}s · Both
        periods include today.
      </small>
      <div className="twocol">
        <section className="panel">
          <h2>This week</h2>
          <small>Visits excluding cancellations</small>
          <div className="chart">
            {days.map((d, i) => (
              <div key={d}>
                <strong>{values[i]}</strong>
                <i
                  style={{
                    height:
                      Math.max(2, (values[i] * 115) / Math.max(1, ...values)) +
                      "px",
                    background: d === today ? "#17684e" : "#a5d3b6",
                  }}
                />
                {pretty(d, "EEE")}
              </div>
            ))}
          </div>
        </section>
        <section className="panel">
          <h2>Consultation types</h2>
          {types.map((t, i) =>
            meter(
              t.short,
              count((v) => v.kind === i),
            ),
          )}
        </section>
        <section className="panel">
          <div className="between">
            <h2>Upcoming visits</h2>
            <Link className="textlink" href="/dashboard/calendar">
              Calendar <ArrowRight size={16} />
            </Link>
          </div>
          {upcoming.slice(0, 5).map((v) => (
            <button className="log" key={v.id} onClick={() => view(v.id)}>
              <span>
                {patients[v.profile].name}
                <small>
                  {stamp(v.at, z)} · {types[v.kind].short}
                </small>
              </span>
              <Badge v={v} />
            </button>
          ))}
          {!upcoming.length && <Empty>No upcoming visits</Empty>}
        </section>
        <section className="panel">
          <h2>Recent booking activity</h2>
          {history
            .filter((h) => scope(h.time))
            .slice(0, 5)
            .map((h, i) => (
              <button className="log" key={i} onClick={() => view(h.id)}>
                <span>
                  {h.action} ·{" "}
                  {patients[visits.find((v) => v.id === h.id)!.profile].name}
                  <small>
                    {h.id} · {stamp(h.time, z)}
                  </small>
                </span>
                <ChevronRight size={17} />
              </button>
            ))}
        </section>
        <section className="panel">
          <h2>Reminder activity</h2>
          {notices.slice(0, 5).map((r) => (
            <button
              className="log"
              key={r.v.id + r.hours}
              onClick={() => view(r.v.id)}
            >
              <span>
                {r.channels} · {r.hours}h reminder
                <small>
                  {stamp(r.at, z)} · {r.v.id}
                </small>
              </span>
              Scheduled
            </button>
          ))}
          {!notices.length && <Empty>No pending reminders</Empty>}
        </section>
        <section className="panel">
          <h2>Patient time zones</h2>
          {zones.map(([key, group]) => meter(key, group!.length))}
        </section>
      </div>
      {id && <VisitDrawer id={id} close={() => view("")} />}
    </Clinic>
  );
}
export function Appointments() {
  const { visits, settings: s, now } = useDemo();
  const [search, find] = useState(""),
    [status, filter] = useState(""),
    [date, setDate] = useState(""),
    [kind, type] = useState(""),
    [id, view] = useState(""),
    [page, move] = useState(0),
    [sort, setSort] = useState("Recent");
  const list = visits
    .filter(
      (v) =>
        (!status || v.status === status) &&
        (!date || day(v.at, s.zone) === date) &&
        (!kind || v.kind === Number(kind)) &&
        (v.id + " " + patients[v.profile].name + " " + v.zone)
          .toLowerCase()
          .includes(search.toLowerCase().trim()),
    )
    .sort((a, b) =>
      sort === "Patient"
        ? patients[a.profile].name.localeCompare(patients[b.profile].name)
        : sort === "Earliest"
          ? a.at - b.at
          : sort === "Latest"
            ? b.at - a.at
            : b.created - a.created,
    );
  const end = Math.max(0, Math.ceil(list.length / 10) - 1),
    current = Math.min(end, page);
  return (
    <Clinic title="Appointments">
      <section className="panel min-w-0">
        <div className="filters" onChange={() => move(0)}>
          <input
            aria-label="Search sample visits"
            placeholder="Sample name or reference"
            value={search}
            onChange={(e) => find(e.target.value)}
          />
          <select
            aria-label="Booking status"
            value={status}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="">All statuses</option>
            {statuses.map((st) => (
              <option key={st}>{st}</option>
            ))}
          </select>
          <select
            aria-label="Visit type"
            value={kind}
            onChange={(e) => type(e.target.value)}
          >
            <option value="">All types</option>
            {types.map((t, i) => (
              <option value={i} key={i}>
                {t.short}
              </option>
            ))}
          </select>
          <input
            aria-label="Visit date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          <label className="row">
            <ArrowUpDown size={17} />
            <select
              value={sort}
              aria-label="Sort"
              onChange={(e) => setSort(e.target.value)}
            >
              {["Recent", "Earliest", "Latest", "Patient"].map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          <button
            className="textlink"
            onClick={() => {
              find("");
              filter("");
              type("");
              setDate("");
              move(0);
              setSort("Recent");
            }}
          >
            Clear
          </button>
        </div>
        <div
          className="scroll"
          tabIndex={0}
          role="region"
          aria-label="Appointments table"
        >
          <table>
            <thead>
              <tr>
                {[
                  "Sample patient",
                  "Consultation",
                  "Date & time",
                  "Patient time zone",
                  "Consent",
                  "Reminders",
                  "Status",
                  "Actions",
                ].map((n) => (
                  <th key={n}>{n}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.slice(current * 10, current * 10 + 10).map((v) => {
                const records = reminders(v, s);
                return (
                  <tr key={v.id}>
                    <td>
                      <strong>{patients[v.profile].name}</strong>
                      <small>{v.id}</small>
                    </td>
                    <td>{types[v.kind].short}</td>
                    <td>
                      {pretty(day(v.at, s.zone), "MMM d, yyyy")}
                      <small>{time(v.at, s.zone)}</small>
                    </td>
                    <td>{v.zone.replaceAll("_", " ")}</td>
                    <td>{v.consent ? "Complete" : "Pending"}</td>
                    <td>
                      {records.length
                        ? records.some((r) => r.at > now)
                          ? "Scheduled"
                          : "Simulated"
                        : "None"}
                    </td>
                    <td>
                      <Badge v={v} />
                    </td>
                    <td>
                      <button className="textlink" onClick={() => view(v.id)}>
                        Details
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!list.length && <Empty>No matching sample appointments.</Empty>}
        <div className="between mt-5">
          <small>{list.length} appointments</small>
          <div className="row">
            <button
              className="icon"
              aria-label="Previous page"
              disabled={!current}
              onClick={() => move(current - 1)}
            >
              <ChevronLeft />
            </button>
            {current + 1} / {end + 1}
            <button
              className="icon"
              aria-label="Next page"
              disabled={current === end}
              onClick={() => move(current + 1)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
      </section>
      {id && <VisitDrawer id={id} close={() => view("")} />}
    </Clinic>
  );
}
function AddVisit({ close, focus }: { close: () => void; focus: string }) {
  const { settings: s, save } = useDemo();
  const [kind, type] = useState(s.enabled[0] ?? 0),
    [profile, choose] = useState(0),
    [at, select] = useState(0),
    [zone, change] = useState(s.zone),
    [error, show] = useState(false);
  const minutes = s.durations[kind],
    { byDay } = useSlots(minutes, s.zone);
  return (
    <Modal title="Add demo appointment" close={close}>
      <div className="twocol mb-4">
        <label>
          Consultation
          <select
            value={kind}
            onChange={(e) => {
              type(+e.target.value);
              select(0);
            }}
          >
            {s.enabled.map((k) => (
              <option value={k} key={k}>
                {types[k].short}
              </option>
            ))}
          </select>
        </label>
        <label>
          Sample patient
          <select value={profile} onChange={(e) => choose(+e.target.value)}>
            {patients.map((p, i) => (
              <option value={i} key={i}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <Picker
        key={kind}
        {...{ minutes, at, zone, select }}
        initialDate={byDay[focus]?.[0]}
        onZone={change}
      />
      {error && <p role="alert">Time no longer available</p>}
      <button
        className="btn mt-4"
        disabled={!at}
        onClick={() =>
          save(
            {
              kind,
              profile,
              at,
              minutes,
              zone: patients[profile].zone,
              method: "Email",
              id: "NS-" + crypto.randomUUID().slice(0, 8).toUpperCase(),
              mine: false,
              consent: false,
              status: "Confirmed",
              created: Date.now(),
            },
            "Added by clinic",
          )
            ? close()
            : show(true)
        }
      >
        Add appointment
      </button>
    </Modal>
  );
}
export function Calendar() {
  const { visits, settings: s, now, configure } = useDemo(),
    z = s.zone,
    today = day(now, z);
  const [focus, set] = useState(today),
    [mode, change] = useState("Week"),
    [id, view] = useState(""),
    [add, show] = useState(false);
  const sunday = dateKey(startOfWeek(parseISO(focus)));
  const dates =
    mode === "Day"
      ? [focus]
      : mode === "Week"
        ? week.map((_, i) => offset(sunday, i))
        : monthCells(focus);
  const advance = (n: number) =>
    set(
      mode === "Month"
        ? dateKey(addMonths(startOfMonth(parseISO(focus)), n))
        : offset(focus, dates.length * n),
    );
  const blocked = s.blocks.includes(focus);
  return (
    <Clinic
      title="Doctor’s calendar"
      action={
        <button
          className="btn"
          disabled={!s.enabled.length}
          onClick={() => show(true)}
        >
          <Plus size={18} />
          Add demo appointment
        </button>
      }
    >
      <section className="panel">
        <div className="between flex-wrap gap-4">
          <div className="row">
            <button
              className="icon"
              aria-label="Previous period"
              onClick={() => advance(-1)}
            >
              <ChevronLeft />
            </button>
            <button
              className="icon"
              aria-label="Next period"
              onClick={() => advance(1)}
            >
              <ChevronRight />
            </button>
            <h2>
              {pretty(focus, mode === "Month" ? "MMMM yyyy" : "MMM d, yyyy")}
            </h2>
          </div>
          <div className="row">
            <button className="textlink" onClick={() => set(today)}>
              Today
            </button>
            <div className="segments">
              {["Day", "Week", "Month"].map((m) => (
                <button
                  key={m}
                  aria-pressed={mode === m}
                  onClick={() => change(m)}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="row flex-wrap my-5">
          {statuses.map((st) => (
            <span key={st} className={"badge " + st}>
              {st}
            </span>
          ))}
        </div>
        <div className="scroll">
          <div className={"agenda " + mode}>
            {dates.map((d) => {
              const list = visits
                .filter((v) => day(v.at, z) === d)
                .sort((a, b) => a.at - b.at);
              return (
                <div key={d} className={d === focus ? "chosen" : ""}>
                  <button
                    className="dayname"
                    aria-pressed={d === focus}
                    onClick={() => set(d)}
                  >
                    {pretty(d, mode === "Day" ? "EEEE, MMMM d" : "EEE d")}
                  </button>
                  {(s.blocks.includes(d) ||
                    s.vacation.includes(d) ||
                    !s.days.includes(parseISO(d).getDay())) && (
                    <small>Closed</small>
                  )}
                  {list.map((v) => (
                    <button
                      className={"entry " + v.status}
                      key={v.id}
                      onClick={() => view(v.id)}
                    >
                      {time(v.at, z)} <span>{patients[v.profile].name}</span>
                      {mode === "Day" &&
                        " · " + types[v.kind].short + " · " + v.status}
                    </button>
                  ))}
                  {!list.length && mode === "Day" && (
                    <Empty>No appointments on this day</Empty>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <div className="actions">
          <button
            className="outline"
            disabled={focus < today}
            onClick={() => configure({ blocks: toggle(s.blocks, focus) })}
          >
            {blocked ? "Unblock" : "Block availability"} ·{" "}
            {pretty(focus, "MMM d")}
          </button>
          <small>
            Choose a date above. Existing visits stay on the calendar.
          </small>
        </div>
      </section>
      {id && <VisitDrawer id={id} close={() => view("")} />}
      {add && <AddVisit focus={focus} close={() => show(false)} />}
    </Clinic>
  );
}
export function toggle<T>(arr: T[], item: T) {
  return arr.includes(item) ? arr.filter((v) => v !== item) : [...arr, item];
}
