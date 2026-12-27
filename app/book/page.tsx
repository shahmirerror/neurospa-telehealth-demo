"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  ArrowLeft,
  ArrowRight,
  Brain,
  MessagesSquare,
  ClipboardPlus,
  LoaderCircle,
  Video,
  UserRoundCheck,
  CalendarDays,
} from "lucide-react";
import { motion } from "motion/react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { types, patients, stamp, CA, Visit } from "@/lib/model";
import { useDemo } from "@/lib/store";
import { Details, Method, Empty } from "@/components/ui";
import { Picker, useSlots } from "@/components/picker";
const labels = ["Consultation", "Date & time", "Patient", "Consent", "Review"];
const titles = [
  "Choose a consultation",
  "Select a date and time",
  "Sample patient details",
  "Telehealth consent",
  "Review your appointment",
];
const consent = [
  [
    "Virtual consultation",
    "I understand that a video visit has limitations and an in-person evaluation may be needed.",
  ],
  [
    "Privacy acknowledgement",
    "I will use a private space for my visit and keep access details confidential.",
  ],
  [
    "Scheduling policy",
    "I have reviewed the sample scheduling and cancellation policy.",
  ],
  [
    "Electronic acknowledgement",
    "I acknowledge these illustrative terms electronically for this demo only.",
  ],
];
const schema = z.object({
  checks: z
    .array(z.boolean())
    .length(4)
    .refine((c) => c.every(Boolean)),
});
function Booking() {
  const router = useRouter(),
    q = useSearchParams();
  const store = useDemo(),
    { settings: s, local, now } = store;
  const initial = s.enabled.includes(Number(q.get("kind")))
    ? Number(q.get("kind"))
    : (s.enabled[0] ?? 0);
  const [kind, setKind] = useState(initial),
    [zone, setZone] = useState(local);
  const minutes = s.durations[kind];
  const { open, byDay } = useSlots(minutes, zone);
  const [at, setAt] = useState(() =>
    open.includes(Number(q.get("at"))) ? Number(q.get("at")) : 0,
  );
  const [step, setStep] = useState(
    s.enabled.length && (q.has("times") || q.has("date")) ? 1 : 0,
  );
  const [profile, setProfile] = useState(-1),
    [sample, setSample] = useState(0),
    [method, setMethod] = useState("Email + SMS");
  const [error, show] = useState(""),
    [busy, wait] = useState(false);
  const { register, trigger, getValues } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { checks: [false, false, false, false] },
  });
  const visit: Visit = {
    kind,
    at,
    minutes,
    profile,
    method,
    zone,
    status: s.approval ? "Pending" : "Confirmed",
    consent: true,
    mine: true,
    created: now,
    id: "",
  };
  function go(n: number) {
    show("");
    setStep(n);
    document.getElementById("viewport")?.scrollTo(0, 0);
    document.getElementById("step-title")?.focus();
  }
  async function next() {
    if (!s.enabled.includes(kind)) {
      go(0);
      show("Choose an enabled visit type.");
      return;
    }
    if (step >= 1 && !open.includes(at)) {
      go(1);
      show(
        at
          ? "That time is no longer available. Please choose another."
          : "Select an available time to continue.",
      );
      return;
    }
    if (step === 2 && profile < 0) {
      show("Use a sample patient to continue.");
      return;
    }
    if (step === 3 && !(await trigger())) {
      show("Please acknowledge all four items to continue.");
      return;
    }
    if (step < 4) {
      go(step + 1);
      return;
    }
    if (!getValues().checks.every(Boolean)) {
      go(3);
      return;
    }
    wait(true);
    await new Promise((resolve) => setTimeout(resolve, 850));
    const live = useDemo.getState();
    const id = "NS-" + crypto.randomUUID().slice(0, 8).toUpperCase();
    if (
      !live.settings.enabled.includes(kind) ||
      live.settings.durations[kind] !== minutes ||
      !live.save(
        {
          ...visit,
          id,
          created: Date.now(),
          status: live.settings.approval ? "Pending" : "Confirmed",
        },
        "Booked",
      )
    ) {
      wait(false);
      go(1);
      show("Availability changed. Please check your selection.");
      return;
    }
    router.push("/confirmation?id=" + id);
  }
  const patient = patients[sample];
  return (
    <main className="page booking">
      <div className="eyebrow">
        <span />
        Virtual consultation
      </div>
      <h1 id="step-title" tabIndex={-1}>
        {titles[step]}
      </h1>
      <ol className="steps">
        {labels.map((l, i) => (
          <li key={l} aria-current={step === i ? "step" : undefined}>
            <button
              onClick={() => go(i)}
              disabled={busy || i > step}
              className={step >= i ? "done" : ""}
            >
              <span>{step > i ? <Check size={16} /> : i + 1}</span>
              {l}
            </button>
          </li>
        ))}
      </ol>
      <div className="bookgrid">
        <div className="panel">
          <motion.div
            key={step}
            initial={{ opacity: 0.45, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.19 }}
          >
            {step === 0 && (
              <>
                <p className="mb-5">
                  Select a video visit with Dr. Elahi. Visit types and durations
                  are illustrative.
                </p>
                {types.map((t, i) => {
                  const Icon = [Brain, MessagesSquare, ClipboardPlus][i];
                  return (
                    s.enabled.includes(i) && (
                      <button
                        className="choice"
                        key={i}
                        aria-pressed={kind === i}
                        onClick={() => {
                          if (kind !== i) setAt(0);
                          setKind(i);
                        }}
                      >
                        <span className="symbol">
                          <Icon />
                        </span>
                        <span>
                          <b>{t.title}</b>
                          <span className="block font-normal muted my-1">
                            {t.detail}
                          </span>
                          <small>
                            {s.durations[i]} min · Video consultation
                          </small>
                        </span>
                        <span className="radio">
                          {kind === i && <Check size={14} />}
                        </span>
                      </button>
                    )
                  );
                })}
                {!s.enabled.length && (
                  <Empty>
                    No visit types enabled. Enable a consultation in clinic
                    settings.
                  </Empty>
                )}
              </>
            )}
            {step === 1 && (
              <Picker
                {...{ zone, minutes, at }}
                initialDate={byDay[q.get("date") || ""]?.[0]}
                onZone={setZone}
                select={(t) => {
                  setAt(t);
                  show("");
                }}
              />
            )}
            {step === 2 && (
              <>
                <div className="hint">
                  Only fictional profiles are available. No personal or medical
                  information is collected.
                </div>
                <label className="my-5">
                  Fictional profile
                  <select
                    value={sample}
                    onChange={(e) => {
                      setSample(+e.target.value);
                      setProfile(-1);
                    }}
                  >
                    {patients.map((p, i) => (
                      <option value={i} key={i}>
                        {p.name} · {p.country}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="twocol">
                  {Object.entries({
                    "First name": patient.first,
                    "Last name": patient.last,
                    Email: patient.email,
                    Phone: patient.phone,
                    Country: patient.country,
                    "Patient type": patient.patient,
                  }).map(([k, v]) => (
                    <label key={k}>
                      {k}
                      <input readOnly value={v} />
                    </label>
                  ))}
                  <Method value={method} change={setMethod} />
                </div>
                <button
                  className="outline mt-5"
                  aria-pressed={profile === sample}
                  onClick={() => {
                    setProfile(sample);
                    show("");
                  }}
                >
                  <UserRoundCheck size={18} />
                  {profile === sample
                    ? "Sample patient selected"
                    : "Use Sample Patient"}
                </button>
              </>
            )}
            {step === 3 && (
              <>
                <div className="hint mb-4">
                  Illustrative only. These acknowledgements have no legal
                  effect.{" "}
                  {s.cancel
                    ? "Changes require " + s.cancel + " hours’ notice."
                    : "Changes are allowed until the visit starts."}
                </div>
                {consent.map(([label, text], i) => (
                  <label className="check" key={label}>
                    <input
                      type="checkbox"
                      {...register(`checks.${i}`)}
                      required
                    />
                    <span>
                      {label}
                      <span className="block muted font-normal">{text}</span>
                    </span>
                  </label>
                ))}
              </>
            )}
            {step === 4 && (
              <>
                <Details v={visit} />
                <div className="hint mt-4">
                  {s.approval
                    ? "The clinic will need to approve this demo request."
                    : "No real appointment will be made or messages sent."}{" "}
                  Use the steps above to edit details.
                </div>
              </>
            )}
          </motion.div>
          {error && <p role="alert">{error}</p>}
          <div className="between mt-6 gap-3">
            <button
              className="textlink"
              disabled={busy}
              onClick={() => (step ? go(step - 1) : router.push("/"))}
            >
              <ArrowLeft size={17} />
              {step ? "Back" : "Home"}
            </button>
            <button
              className="btn"
              disabled={busy || !s.enabled.length}
              onClick={next}
            >
              {busy ? (
                <>
                  <LoaderCircle className="animate-spin" size={18} />
                  Processing…
                </>
              ) : step === 4 ? (
                "Confirm Demo Appointment"
              ) : (
                <>
                  Continue
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </div>
        </div>
        <div className="panel summary">
          <h2>Appointment summary</h2>
          <p className="row">
            <Video size={18} />
            Dr. Elahi · Video visit
          </p>
          <strong>{types[kind].title}</strong>
          <p>{minutes} minutes</p>
          <hr />
          <span className="row">
            <CalendarDays size={18} />
            {at ? stamp(at, zone) : "Time to be selected"}
          </span>
          {!!at && (
            <>
              <p>{zone.replaceAll("_", " ")}</p>
              <small>{stamp(at, CA)} California</small>
            </>
          )}
          {profile >= 0 && (
            <>
              <hr />
              {patients[profile].name} · {method}
            </>
          )}
          <hr />
          <small>
            Independent concept · Simulated availability and sample data only.
          </small>
        </div>
      </div>
    </main>
  );
}
export default function Book() {
  return (
    <Suspense>
      <Booking />
    </Suspense>
  );
}
