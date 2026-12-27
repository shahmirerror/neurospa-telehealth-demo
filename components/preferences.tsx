"use client";
import { useState } from "react";
import { Check, X } from "lucide-react";
import { useDemo } from "@/lib/store";
import { types, pretty, day, hhmm, offset } from "@/lib/model";
import { Clinic, toggle } from "./clinic";
import { Zone } from "./ui";
import { week } from "./picker";
function Numeric({
  label,
  current,
  values,
  change,
}: {
  label: string;
  current: number;
  values: number[];
  change: (n: number) => void;
}) {
  return (
    <label>
      {label}
      <select value={current} onChange={(e) => change(+e.target.value)}>
        {values.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
}
function Blocks({ vacation = false }) {
  const { settings: s, configure, now } = useDemo();
  const key = vacation ? "vacation" : "blocks",
    min = day(now, s.zone);
  const [from, set] = useState(min),
    [end, until] = useState(min);
  const last = vacation ? end : from;
  return (
    <div className="panel">
      <h2>{vacation ? "Vacation days" : "Blocked dates"}</h2>
      <div className="filters my-4">
        <label>
          {vacation ? "From" : "Date"}
          <input
            type="date"
            min={min}
            value={from}
            onChange={(e) => {
              set(e.target.value);
              if (e.target.value > end) until(e.target.value);
            }}
          />
        </label>
        {vacation && (
          <label>
            Through
            <input
              type="date"
              min={from}
              max={from ? offset(from, 365) : undefined}
              value={end}
              onChange={(e) => until(e.target.value)}
            />
          </label>
        )}
        <button
          className="outline"
          disabled={
            !from ||
            from < min ||
            last < from ||
            last > offset(from, 365) ||
            (!vacation && s.blocks.includes(from))
          }
          onClick={() => {
            const dates = new Set(s[key]);
            for (let d = from; d <= last; d = offset(d, 1)) dates.add(d);
            configure({ [key]: [...dates].sort() });
          }}
        >
          {vacation ? "Add vacation" : "Block date"}
        </button>
      </div>
      <div className="row flex-wrap">
        {s[key].length ? (
          s[key].map((d) => (
            <button
              className="badge"
              key={d}
              aria-label={"Remove " + d}
              onClick={() => configure({ [key]: toggle(s[key], d) })}
            >
              {pretty(d, "MMM d, yyyy")}
              <X size={15} />
            </button>
          ))
        ) : (
          <small>No dates selected</small>
        )}
      </div>
    </div>
  );
}
function Saved() {
  return (
    <span className="row text-sm">
      <Check size={18} />
      Auto-save on
    </span>
  );
}
export function Availability() {
  const { settings: s, configure } = useDemo();
  const hours = ["open", "lunch", "resume", "close"] as const;
  return (
    <Clinic title="Availability" action={<Saved />}>
      <p>
        Changes apply to new bookings immediately. Existing visits are
        preserved.
      </p>
      <div className="panel stack">
        <h2>Working days</h2>
        <div className="days">
          {week.map((label, i) => (
            <button
              key={label}
              aria-pressed={s.days.includes(i)}
              onClick={() => configure({ days: toggle(s.days, i) })}
            >
              {label}
            </button>
          ))}
        </div>
        <h2>Clinic hours</h2>
        <div className="twocol">
          {hours.map((k, i) => (
            <label key={k}>
              {
                ["Opening time", "Lunch starts", "Lunch ends", "Closing time"][
                  i
                ]
              }
              <select
                value={s[k]}
                onChange={(e) => configure({ [k]: +e.target.value })}
              >
                {Array.from({ length: 96 }, (_, j) => j * 15)
                  .filter(
                    (n) =>
                      (i === 0 || n >= s[hours[i - 1]] + (i === 3 ? 15 : 0)) &&
                      (i === 3 || n <= s[hours[i + 1]] - (i === 2 ? 15 : 0)),
                  )
                  .map((n) => (
                    <option value={n} key={n}>
                      {hhmm(n)}
                    </option>
                  ))}
              </select>
            </label>
          ))}
        </div>
        <small>{s.zone} · Use matching lunch times for no break.</small>
      </div>
      <div className="panel stack">
        <h2>Booking rules</h2>
        <div className="twocol">
          {types.map((t, i) => (
            <Numeric
              key={i}
              label={t.short + " (min)"}
              values={[15, 30, 45, 60, 75, 90, 120]}
              current={s.durations[i]}
              change={(n) =>
                configure({
                  durations: s.durations.map((v, j) => (i === j ? n : v)),
                })
              }
            />
          ))}
          <Numeric
            label="Buffer (min)"
            values={[0, 5, 10, 15, 20, 30, 45, 60]}
            current={s.buffer}
            change={(buffer) => configure({ buffer })}
          />
          <Numeric
            label="Maximum visits per day"
            values={Array.from({ length: 24 }, (_, i) => i + 1)}
            current={s.max}
            change={(max) => configure({ max })}
          />
          <Numeric
            label="Minimum notice (hours)"
            values={[0, 1, 2, 4, 8, 12, 24, 48, 72, 168]}
            current={s.notice}
            change={(notice) => configure({ notice })}
          />
        </div>
      </div>
      <div className="twocol">
        <Blocks />
        <Blocks vacation />
      </div>
    </Clinic>
  );
}
export function Settings() {
  const { settings: s, configure } = useDemo();
  return (
    <Clinic title="Scheduling settings" action={<Saved />}>
      <div className="twocol">
        <div className="panel stack">
          <h2>Clinic preferences</h2>
          <strong>Clinic time zone</strong>
          <Zone
            label="Clinic time zone"
            value={s.zone}
            change={(zone) => configure({ zone })}
          />
          <Numeric
            label="Cancellation & change notice (hours)"
            current={s.cancel}
            values={[0, 1, 2, 4, 12, 24, 48, 72]}
            change={(cancel) => configure({ cancel })}
          />
          <label className="check">
            <input
              type="checkbox"
              checked={s.approval}
              onChange={() => configure({ approval: !s.approval })}
            />
            Require staff approval for new requests
          </label>
          <h2>Consultation types</h2>
          {types.map((t, i) => (
            <label className="check" key={i}>
              <input
                type="checkbox"
                checked={s.enabled.includes(i)}
                onChange={() =>
                  configure({ enabled: toggle(s.enabled, i).sort() })
                }
              />
              {t.title}
            </label>
          ))}
        </div>
        <div className="panel stack">
          <h2>Notifications</h2>
          <p>
            Sample reminders follow patient preferences and these settings. No
            messages are sent.
          </p>
          {(["email", "sms"] as const).map((k, i) => (
            <label className="check" key={k}>
              <input
                type="checkbox"
                checked={s[k]}
                onChange={() => configure({ [k]: !s[k] })}
              />
              {i ? "SMS" : "Email"} notifications
            </label>
          ))}
          <h2>Reminder intervals</h2>
          {[48, 24, 12, 2, 1].map((n) => (
            <label key={n} className="check">
              <input
                type="checkbox"
                checked={s.intervals.includes(n)}
                onChange={() =>
                  configure({
                    intervals: toggle(s.intervals, n).sort((a, b) => b - a),
                  })
                }
              />
              {n} hour{n !== 1 ? "s" : ""} before the visit
            </label>
          ))}
        </div>
      </div>
    </Clinic>
  );
}
