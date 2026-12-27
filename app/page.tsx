"use client";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import {
  Video,
  Globe2,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ArrowUpRight,
  Brain,
  MessagesSquare,
  ClipboardPlus,
  Plus,
  MapPin,
  Phone,
  Mail,
  CalendarDays,
} from "lucide-react";
import { useDemo } from "@/lib/store";
import { time, types, pretty, stamp } from "@/lib/model";
import { BookLink, Empty } from "@/components/ui";
import { useSlots } from "@/components/picker";
function Widget() {
  const { local, settings, ready } = useDemo();
  const kind = settings.enabled[0] ?? 0;
  const { keys, byDay, open } = useSlots(settings.durations[kind], local);
  const [index, set] = useState(0);
  const start = Math.min(index, Math.max(0, keys.length - 5));
  const dates = keys.slice(start, start + 5);
  const [chosen, choose] = useState("");
  const date = dates.includes(chosen) ? chosen : dates[0];
  const slots = byDay[date] || [];
  const last = dates.at(-1);
  return (
    <div className="widget" id="availability">
      <div className="between gap-2">
        <h2>Upcoming availability</h2>
        <span className="demo">
          <i /> Demo
        </span>
      </div>
      <div className="row muted mt-2 text-sm">
        <Video size={18} />
        Virtual consultation with Dr. Elahi
      </div>
      {!ready ? (
        <p className="loading">Checking sample times…</p>
      ) : date && settings.enabled.length ? (
        <>
          <div className="between monthnav">
            <strong>
              {last && last.slice(0, 7) !== dates[0].slice(0, 7)
                ? pretty(
                    dates[0],
                    last.slice(0, 4) === dates[0].slice(0, 4)
                      ? "MMM"
                      : "MMM yyyy",
                  ) +
                  " – " +
                  pretty(last, "MMM yyyy")
                : pretty(date, "MMMM yyyy")}
            </strong>
            <div className="row">
              {[-1, 1].map((n) => (
                <button
                  key={n}
                  className="icon"
                  disabled={n < 0 ? !start : start + 5 >= keys.length}
                  onClick={() => {
                    set(Math.max(start + n * 5, 0));
                    choose("");
                  }}
                  aria-label={n < 0 ? "Previous dates" : "Next dates"}
                >
                  {n < 0 ? <ChevronLeft /> : <ChevronRight />}
                </button>
              ))}
            </div>
          </div>
          <div className="dates">
            {dates.map((d) => (
              <button
                key={d}
                aria-pressed={date === d}
                onClick={() => choose(d)}
              >
                {pretty(d, "EEE")}{" "}
                <b>{pretty(d, "d")}</b>
                <span className="sr-only"> {pretty(d, "MMMM yyyy")}</span>
              </button>
            ))}
          </div>
          <div className="between timeslabel">
            <span>
              {date === keys[0] ? "Next available times" : "Available times"}
            </span>
            <Link href={"/book?kind=" + kind + "&date=" + date}>
              View all <ArrowRight size={15} />
            </Link>
          </div>
          <div className="slotlist">
            {slots.slice(0, 3).map((t) => (
              <Link
                aria-label={
                  (t === open[0] ? "Next available · " : "") + time(t, local)
                }
                href={"/book?kind=" + kind + "&at=" + t}
                key={t}
              >
                {time(t, local)}
              </Link>
            ))}
          </div>
          <div className="row widgetzone">
            <Globe2 size={16} /> {local.replaceAll("_", " ")} <span>·</span>{" "}
            Your time zone
          </div>
          <span className="sr-only">
            Next available {stamp(open[0], local)}
          </span>
        </>
      ) : (
        <Empty>No demo availability in the next 60 days.</Empty>
      )}
    </div>
  );
}
const faq = [
  [
    "Is this a real appointment?",
    "No. This independent concept uses simulated availability and sample profiles. It does not contact NeuroSpa or reserve clinical time.",
  ],
  [
    "Can I request a second opinion?",
    "NeuroSpa describes virtual second opinions on its telehealth page. Choose Second opinion in the demo to see the proposed process.",
  ],
  [
    "How would I join my consultation?",
    "NeuroSpa describes joining a Zoom televisit through Power2Patient. The demo only previews those steps. It has no connection to the patient portal.",
  ],
  [
    "Can I change my appointment?",
    "Use Manage Appointment to reschedule or cancel a sample visit. Changes are stored in this browser and reflected in the clinic dashboard.",
  ],
];
export default function Home() {
  const s = useDemo((d) => d.settings);
  return (
    <main className="home">
      <section className="hero">
        <Image
          alt=""
          src="/coast.webp"
          fill
          preload
          sizes="100vw"
          className="object-cover"
        />
        <div className="wrap heroInner">
          <div className="intro">
            <div className="eyebrow">
              <span /> NeuroSpa Telehealth
            </div>
            <h1>
              Your Neurology
              <br />
              Consultation,
              <br />
              <em>On Your Schedule.</em>
            </h1>
            <p>
              Choose a convenient appointment time and request a virtual
              consultation with Dr. Elahi from the comfort of your home.
            </p>
            <div className="heroActions">
              <BookLink />
              <Link className="textlink" href="/book?times=1">
                View Available Times
                <ChevronDown size={16} />
              </Link>
            </div>
          </div>
          <Widget />
        </div>
      </section>
      <section id="services" className="wrap section">
        <div className="eyebrow">
          <span />
          Our services
          <span />
        </div>
        <h2>Virtual Consultation Services</h2>
        <div className="cards">
          {types.map((t, i) => {
            const Icon = [Brain, MessagesSquare, ClipboardPlus][i];
            return (
              <Link
                key={t.short}
                className="card"
                href={s.enabled.includes(i) ? "/book?kind=" + i : "/book"}
              >
                <div className="between">
                  <span className="symbol">
                    <Icon />
                  </span>
                  <ArrowUpRight />
                </div>
                <h3>{t.short}</h3>
                <p>{t.detail}</p>
                <small>
                  {s.enabled.includes(i)
                    ? s.durations[i] + " min · Sample video visit"
                    : "See other available visits"}
                </small>
              </Link>
            );
          })}
        </div>
      </section>
      <section id="how">
        <div className="wrap section">
          <div className="eyebrow">
            <span />
            How it works
            <span />
          </div>
          <h2>Request a visit in three steps</h2>
          <div className="cards">
            {["Choose a consultation", "Pick a time", "Review and confirm"].map(
              (title, i) => (
                <div key={title}>
                  <span className="num">0{i + 1}</span>
                  <h3>{title}</h3>
                  <p>
                    {
                      [
                        "Select the kind of conversation you’d like to have with Dr. Elahi.",
                        "Compare available appointments in your time zone and California time.",
                        "Choose a sample patient, acknowledge demo consent and review your request.",
                      ][i]
                    }
                  </p>
                </div>
              ),
            )}
          </div>
        </div>
      </section>
      <section className="wrap section split">
        <div>
          <Globe2 size={34} />
          <h2>Joining from abroad?</h2>
          <p>
            NeuroSpa welcomes international requests for virtual consultations
            and second opinions. Compare times in your city with the California
            office. The clinic would need to verify eligibility for your
            location.
          </p>
          <Link className="textlink mt-5" href="/book?times=1">
            Explore times <ArrowRight size={17} />
          </Link>
        </div>
        <div>
          <h2>Common questions</h2>
          {faq.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Plus size={18} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="contact">
        <div className="wrap section split">
          <div>
            <h2>Ready to try a virtual visit?</h2>
            <BookLink />
          </div>
          <div>
            <h3>California office</h3>
            <p className="row">
              <MapPin />
              2121 E. Coast Hwy, Suite 260, Corona del Mar, CA 92625
            </p>
            <p className="row">
              <Phone />
              +1 949-652-7301
            </p>
            <p className="row">
              <Mail />
              info@neurospabrain.com
            </p>
            <p className="row">
              <CalendarDays />
              Monday – Friday, 9 am – 5 pm PT
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
