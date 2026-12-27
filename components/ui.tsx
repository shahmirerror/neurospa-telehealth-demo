"use client";
import { type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X, Globe2, ArrowRight } from "lucide-react";
import Link from "next/link";
import {
  zones,
  patients,
  types,
  CA,
  pretty,
  time,
  day,
  Visit,
} from "@/lib/model";
import { useDemo } from "@/lib/store";
export function Modal({
  title,
  children,
  close,
  drawer = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  drawer?: boolean;
}) {
  return (
    <Dialog.Root open onOpenChange={(v) => !v && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="backdrop" />
        <Dialog.Content
          aria-describedby={undefined}
          className={"modal " + (drawer ? "drawer" : "")}
        >
          <div className="between mb-5">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close className="icon" aria-label="Close">
              <X />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export function BookLink({
  label = "Book a Virtual Consultation",
  href = "/book",
}) {
  return (
    <Link className="btn" href={href}>
      {label}
      <ArrowRight size={19} />
    </Link>
  );
}
export function Zone({
  value,
  change,
  label = "Your time zone",
}: {
  value: string;
  change: (s: string) => void;
  label?: string;
}) {
  return (
    <label className="zone">
      <Globe2 size={17} />
      <select
        aria-label={label}
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        {zones(value).map((z) => (
          <option key={z} value={z}>
            {z.replaceAll("_", " ")}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Method({
  value,
  change,
}: {
  value: string;
  change: (s: string) => void;
}) {
  return (
    <label>
      Preferred communication
      <select value={value} onChange={(e) => change(e.target.value)}>
        {["Email", "SMS", "Email + SMS"].map((m) => (
          <option key={m}>{m}</option>
        ))}
      </select>
    </label>
  );
}
export function Badge({ v }: { v: Visit }) {
  return <span className={"badge " + v.status}>{v.status}</span>;
}
export function Details({ v, short = false }: { v: Visit; short?: boolean }) {
  const s = useDemo((d) => d.settings);
  const p = patients[v.profile];
  const rows = [
    ["Consultation", types[v.kind].title],
    ["Provider", "Dr. Elahi · Video · " + v.minutes + " min"],
    ["Local date", pretty(day(v.at, v.zone))],
    ["Local time", time(v.at, v.zone) + " · " + v.zone.replaceAll("_", " ")],
    [
      "California",
      pretty(day(v.at, CA), "MMM d") + " · " + time(v.at, CA) + " PT",
    ],
    ...(s.zone !== CA
      ? [
          [
            "Clinic",
            pretty(day(v.at, s.zone), "MMM d") +
              " · " +
              time(v.at, s.zone) +
              " " +
              s.zone,
          ],
        ]
      : []),
    ...(!short
      ? [
          ["Sample patient", p.name + " · " + p.patient],
          ["Contact", p.email + " · " + p.phone],
          ["Country", p.country],
          ["Preferences", v.method],
          ["Demo consent", v.consent ? "Acknowledged" : "Pending"],
        ]
      : []),
  ];
  return (
    <dl>
      {rows.map(([label, val]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{val}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}
