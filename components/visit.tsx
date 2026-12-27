"use client";
import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Check,
  CalendarPlus,
  Mail,
  MessageSquare,
  Video,
  Clock3,
} from "lucide-react";
import { motion } from "motion/react";
import { useDemo } from "@/lib/store";
import { Visit, stamp, patients, active, reminders, Status } from "@/lib/model";
import { Details, Badge, Zone, Method, Modal, BookLink } from "./ui";
import { Picker } from "./picker";

function download(v: Visit) {
  const utc = (t: number) =>
    new Date(t)
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  const body = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Independent demo//NeuroSpa//EN",
    "BEGIN:VEVENT",
    "UID:" + v.id + "@example.com",
    "DTSTAMP:" + utc(Date.now()),
    "DTSTART:" + utc(v.at),
    "DTEND:" + utc(v.at + 60000 * v.minutes),
    "SUMMARY:Demo only - Virtual consultation",
    "DESCRIPTION:Sample event only. No real consultation.",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([body], { type: "text/calendar;charset=utf-8" }),
  );
  a.download = v.id + ".ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export function Controls({ v, staff = false }: { v: Visit; staff?: boolean }) {
  const { settings: s, now, save } = useDemo();
  const [dialog, set] = useState(""),
    [at, select] = useState(0),
    [zone, change] = useState(v.zone),
    [error, show] = useState("");
  function close() {
    set("");
    select(0);
    show("");
  }
  const allowed = active(v) && (staff || v.at > now + s.cancel * 3600000);
  const changeStatus = (status: Status) => {
    save({ ...v, status }, status);
    close();
  };
  const local = stamp(v.at, v.zone) + " (" + v.zone.replaceAll("_", " ") + ")";
  return (
    <>
      {active(v) && !allowed && (
        <p className="hint mt-3">
          The change window has closed.{" "}
          {s.cancel > 0 && "Changes require " + s.cancel + " hours’ notice."}
        </p>
      )}
      <div className="actions">
        {staff && active(v) && (
          <>
            {v.status === "Pending" && (
              <button className="btn" onClick={() => changeStatus("Confirmed")}>
                Confirm appointment
              </button>
            )}
            <button
              className="outline"
              onClick={() => changeStatus("Completed")}
            >
              Mark as completed
            </button>
            <button className="outline" onClick={() => changeStatus("No-show")}>
              Mark as no-show
            </button>
          </>
        )}
        {!staff && active(v) && (
          <button className="outline" onClick={() => download(v)}>
            <CalendarPlus size={17} />
            Add to Calendar
          </button>
        )}
        {allowed && (
          <>
            <button
              className="outline"
              onClick={() => {
                change(v.zone);
                set("Reschedule appointment");
              }}
            >
              Reschedule
            </button>
            <button
              className="textlink danger"
              onClick={() => set("Cancel appointment")}
            >
              Cancel appointment
            </button>
          </>
        )}
      </div>
      <div className="actions">
        {!staff && (
          <button className="textlink" onClick={() => set("Email preview")}>
            <Mail size={17} />
            Email preview
          </button>
        )}
        <button className="textlink" onClick={() => set("Reminder preview")}>
          <MessageSquare size={17} />
          {staff ? "Preview reminder" : "SMS reminder preview"}
        </button>
        {!staff && active(v) && (
          <button
            className="textlink"
            onClick={() => set("Joining instructions")}
          >
            <Video size={17} />
            Joining instructions
          </button>
        )}
      </div>
      {dialog && (
        <Modal title={dialog} close={close}>
          {dialog === "Reschedule appointment" ? (
            <>
              <p className="mb-5">Current visit · {local}</p>
              <Picker
                minutes={v.minutes}
                zone={zone}
                onZone={change}
                at={at}
                select={select}
                omit={v.id}
                old={v.at}
              />
              {error && <p role="alert">{error}</p>}
              <button
                className="btn mt-5"
                disabled={!at || !allowed}
                onClick={() =>
                  save({ ...v, zone, at, created: Date.now() }, "Rescheduled")
                    ? close()
                    : show("That slot has changed. Select another time.")
                }
              >
                Confirm reschedule
              </button>
            </>
          ) : dialog === "Cancel appointment" ? (
            <>
              <p>Release the demo appointment on {local}?</p>
              <div className="actions">
                <button className="outline" onClick={close}>
                  Keep appointment
                </button>
                <button
                  className="btn red"
                  disabled={!allowed}
                  onClick={() => changeStatus("Cancelled")}
                >
                  Confirm cancellation
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="hint mb-4">
                Preview only · No messages or links are sent.
              </div>
              {dialog === "Joining instructions" ? (
                <p>
                  After clinic confirmation, you would follow the registration
                  instructions sent by staff. Sign in to Power2Patient, choose
                  “Click to Join Televisit” and check your camera and microphone
                  in Zoom. This demo has no live portal or video connection.
                </p>
              ) : dialog === "Email preview" ? (
                <>
                  <strong>
                    Appointment {v.status.toLowerCase()} · {v.id}
                  </strong>
                  <p className="my-4">
                    Hello {patients[v.profile].first}, your virtual appointment
                    with Dr. Elahi for {local} is {v.status.toLowerCase()}.{" "}
                    {active(v) &&
                      "You can review your appointment and notification preferences in Manage Appointment."}
                  </p>
                </>
              ) : (
                <>
                  <strong>Sample reminder · {v.id}</strong>
                  <p>
                    Hi {patients[v.profile].first}, a reminder of your virtual
                    consultation with Dr. Elahi on {local}.
                  </p>
                  <p className="mt-4">
                    {reminders(v, s)
                      .map((r) => r.channels + " · " + stamp(r.at, v.zone))
                      .join(" / ") || "No reminders scheduled."}
                  </p>
                </>
              )}
            </>
          )}
        </Modal>
      )}
    </>
  );
}
export function VisitDrawer({ id, close }: { id: string; close: () => void }) {
  const v = useDemo((d) => d.visits.find((v) => v.id === id));
  return v ? (
    <Modal drawer title={v.id} close={close}>
      <Badge v={v} />
      <Details v={v} />
      <Controls v={v} staff />
    </Modal>
  ) : null;
}
function PatientView({ confirmation }: { confirmation: boolean }) {
  const { visits, save, settings: s, now } = useDemo(),
    q = useSearchParams();
  const mine = visits
    .filter((v) => v.mine)
    .sort((a, b) => b.created - a.created);
  const [id, set] = useState(q.get("id"));
  const v = mine.find((v) => v.id === id) || mine[0];
  if (!v)
    return (
      <main className="page text-center">
        <div className="panel">
          <h1>No demo appointments yet</h1>
          <p className="my-5">
            Book a sample consultation in this browser to see it here.
          </p>
          <BookLink />
        </div>
      </main>
    );
  const events = active(v)
    ? [
        [
          v.status === "Confirmed" ? "Appointment booked" : "Request received",
          stamp(v.created, v.zone),
        ],
        [
          "Confirmation " + (v.status === "Confirmed" ? "prepared" : "pending"),
          v.method,
        ],
        ...reminders(v, s).map((r) => [
          r.hours +
            "-hour reminder " +
            (r.at > now ? "scheduled" : "simulated"),
          stamp(r.at, v.zone) + " · " + r.channels,
        ]),
        ["Virtual consultation", stamp(v.at, v.zone)],
      ]
    : [[v.status, stamp(v.at, v.zone)]];
  return (
    <main className="page">
      <div className="text-center mb-8">
        {confirmation && (
          <motion.div
            className="symbol mb-4"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
          >
            <Check />
          </motion.div>
        )}
        <h1>
          {confirmation
            ? v.status === "Confirmed"
              ? "Demo appointment confirmed"
              : v.status === "Pending"
                ? "Appointment requested"
                : "Appointment " + v.status.toLowerCase()
            : "Manage appointment"}
        </h1>
        <p className="mt-3">
          Reference <b data-testid="reference">{v.id}</b> · No real visit or
          messages
        </p>
      </div>
      <div className="bookgrid">
        <div className="panel">
          <div className="between mb-3">
            <h2>Visit details</h2>
            <Badge v={v} />
          </div>
          {!confirmation && mine.length > 1 && (
            <label>
              My appointments
              <select value={v.id} onChange={(e) => set(e.target.value)}>
                {mine.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.id} · {stamp(a.at, a.zone)} · {a.status}
                  </option>
                ))}
              </select>
            </label>
          )}
          <Details v={v} />
          {confirmation && (
            <Link className="btn mt-5" href={"/manage?id=" + v.id}>
              Manage appointment
            </Link>
          )}
          <Controls v={v} key={v.id} />
        </div>
        <div className="stack">
          {!confirmation && (
            <div className="panel stack">
              <h2>Preferences</h2>
              <Zone
                value={v.zone}
                change={(zone) => save({ ...v, zone }, "Time zone updated")}
              />
              <Method
                value={v.method}
                change={(method) =>
                  save({ ...v, method }, "Preferences updated")
                }
              />
              <small>Saved automatically on this browser.</small>
            </div>
          )}
          <div className="panel">
            <h2>Visit timeline</h2>
            <p className="mb-5">Simulated notifications</p>
            {events.map(([name, value], i) => (
              <div className="event" key={name}>
                {i < 2 ? <Check size={17} /> : <Clock3 size={17} />}
                <div>
                  <b>{name}</b>
                  <small className="block">{value}</small>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <Link className="textlink mt-6" href="/">
        Return to homepage
      </Link>
    </main>
  );
}
export function Patient({ confirmation = false }) {
  return (
    <Suspense>
      <PatientView confirmation={confirmation} />
    </Suspense>
  );
}
