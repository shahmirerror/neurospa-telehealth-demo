"use client";
import { Button } from "./button";
import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight, Sun, Sunrise, Moon } from "lucide-react";
import { addMonths, parseISO, startOfMonth } from "date-fns";
import {
  availability,
  day,
  pretty,
  dateKey,
  monthCells,
  time,
  stamp,
  CA,
} from "@/lib/model";
import { useDemo } from "@/lib/store";
import { Zone, Empty } from "./ui";
export function useSlots(minutes: number, zone: string, omit?: string) {
  const { settings, visits, history, now } = useDemo();
  return useMemo(() => {
    const { open, full } = availability(
      { settings, visits, history },
      minutes,
      now,
      omit,
    );
    const byDay = Object.groupBy(open, (t) => day(t, zone));
    return { open, full, byDay, keys: Object.keys(byDay) };
  }, [settings, visits, history, now, minutes, zone, omit]);
}
export const week = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export function Picker({
  minutes,
  zone,
  onZone,
  at,
  select,
  omit,
  old,
  initialDate,
}: {
  minutes: number;
  zone: string;
  onZone: (z: string) => void;
  at: number;
  select: (at: number) => void;
  omit?: string;
  old?: number;
  initialDate?: number;
}) {
  const { keys, byDay, full } = useSlots(minutes, zone, omit);
  const { now, settings } = useDemo();
  const [h24, set24] = useState(false);
  const [anchor, setAnchor] = useState(at || initialDate || 0);
  const focus = anchor ? day(anchor, zone) : keys[0] || day(now, zone);
  const [page, setPage] = useState("");
  const current = page || focus;
  const month = (n: number) =>
    dateKey(addMonths(startOfMonth(parseISO(current)), n));
  const visible = monthCells(current);
  const slots = byDay[focus]?.filter((t) => t !== old) || [];
  return (
    <div className="picker">
      <div className="between flex-wrap gap-2">
        <Zone
          value={zone}
          change={(z) => {
            onZone(z);
            setPage("");
            setAnchor(at);
          }}
        />
        <div className="segments">
          {[false, true].map((flag) => (
            <button
              key={String(flag)}
              aria-pressed={flag === h24}
              onClick={() => set24(flag)}
            >
              {flag ? "24h" : "12h"}
            </button>
          ))}
        </div>
      </div>
      <div className="between my-4">
        <Button
          variant="icon"
          aria-label="Previous month"
          disabled={month(0) <= day(now, zone)}
          onClick={() => setPage(month(-1))}
        >
          <ChevronLeft />
        </Button>
        <strong>{pretty(current, "MMMM yyyy")}</strong>
        <Button
          variant="icon"
          disabled={month(1) > day(now + 60 * 86400000, zone)}
          aria-label="Next month"
          onClick={() => setPage(month(1))}
        >
          <ChevronRight />
        </Button>
      </div>
      <div className="month">
        {week.map((w) => (
          <small key={w}>{w}</small>
        ))}
        {visible.map((d) => {
          const outside = d.slice(0, 7) !== current.slice(0, 7);
          const first = byDay[d]?.find((t) => t !== old);
          const booked = !first && full.includes(d);
          return outside ? (
            <span key={d} />
          ) : (
            <button
              aria-label={pretty(d) + (booked ? ", fully booked" : "")}
              disabled={!first}
              className={booked ? "full" : ""}
              aria-pressed={d === focus}
              key={d}
              onClick={() => {
                setAnchor(first!);
                select(0);
                setPage("");
              }}
            >
              {Number(d.slice(-2))}
            </button>
          );
        })}
      </div>
      <small className="block my-3">
        Green dates have openings · Strikethrough means fully booked
      </small>
      {!keys.length ? (
        <Empty>
          No openings in the next 60 days. Try another consultation or change
          the demo availability.
        </Empty>
      ) : current.slice(0, 7) !== focus.slice(0, 7) ? (
        <Empty>Choose an available date to see times.</Empty>
      ) : (
        <>
          <h3>{pretty(focus, "EEEE, MMMM d")}</h3>
          {["Morning", "Afternoon", "Evening"].map((label, i) => {
            const group = slots.filter((t) => {
              const hour = Number(time(t, zone, true).slice(0, 2));
              return (hour < 12 ? 0 : hour < 17 ? 1 : 2) === i;
            });
            const Icon = [Sunrise, Sun, Moon][i];
            return group.length ? (
              <div key={label}>
                <div className="row my-3 muted text-sm">
                  <Icon size={16} />
                  {label}
                </div>
                <div className="slotlist">
                  {group.map((t) => (
                    <button
                      key={t}
                      aria-pressed={at === t}
                      onClick={() => select(t)}
                    >
                      {time(t, zone, h24)}
                    </button>
                  ))}
                </div>
              </div>
            ) : null;
          })}
          {!slots.length && <Empty>Choose another day for more times.</Empty>}
        </>
      )}
      <div className="hint mt-5" aria-live="polite">
        {at ? (
          <>
            <b>
              {stamp(at, zone)} · {zone.replaceAll("_", " ")}
            </b>
            <br />
            {stamp(at, CA)} California time
          </>
        ) : (
          "Dates are shown in your time zone. The California office follows Pacific time."
        )}
        {settings.zone !== CA && <div>Scheduling zone · {settings.zone}</div>}
      </div>
    </div>
  );
}
