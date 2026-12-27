"use client";
import { useState } from "react";
import { Check, ArrowUpRight } from "lucide-react";
import { BookLink } from "@/components/ui";
const money = (value: number) =>
  value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
export default function Overview() {
  const [values, set] = useState([100, 12, 30, 60]);
  const [requests, minutes, cost, percent] = values,
    hours = (requests * minutes * percent) / 6000;
  return (
    <main className="page overview stack">
      <div className="pitch">
        <div className="eyebrow">
          <span />
          For Dr. Elahi & the NeuroSpa team
        </div>
        <h1>A Simpler Way to Manage Virtual Consultations</h1>
        <p>
          Let patients request a time when it’s convenient for them. Give staff
          one place to review consent, availability and changes.
        </p>
        <div className="actions">
          <BookLink label="Experience Patient Booking" />
          <BookLink label="Explore Clinic Dashboard" href="/dashboard" />
        </div>
      </div>
      <div className="twocol">
        <section className="panel">
          <h2>Today’s published process</h2>
          <p>
            On the clinic’s{" "}
            <a
              className="underline"
              href="https://neurospabrain.com/telehealth/"
              target="_blank"
              rel="noopener noreferrer"
            >
              telehealth page
            </a>
            , patients are asked to
          </p>
          <ol className="list-decimal pl-5">
            <li>Complete the online consent form</li>
            <li>Read and accept the terms</li>
            <li>Call or email to schedule</li>
          </ol>
          <h3>Potential friction</h3>
          <p>
            Manual availability coordination and staff-assisted appointment
            changes could require extra calls. International patients may face
            time zone confusion or a wait for office hours. These are hypotheses
            to validate with staff.
          </p>
        </section>
        <section className="panel mint">
          <h2>Proposed experience</h2>
          {[
            "Consultation selection in one place",
            "Live availability from the clinic calendar",
            "Automatic time zone conversion",
            "Consent during booking",
            "Appointment confirmation",
            "Automated reminders",
            "Self-service rescheduling and cancellation",
            "A centralized clinic dashboard",
          ].map((t) => (
            <div key={t} className="row my-3">
              <Check size={18} />
              {t}
            </div>
          ))}
          <p>
            Fewer handoffs could reduce scheduling work and help more patients
            finish their requests.
          </p>
        </section>
      </div>
      <section className="panel">
        <h2>Administrative savings calculator</h2>
        <p>
          Illustrative estimates only. These assumptions do not come from
          NeuroSpa’s financial or operational records.
        </p>
        <div className="twocol mt-7">
          <div className="stack">
            {[
              "Monthly appointment requests",
              "Scheduling minutes per request",
              "Hourly staff cost (USD)",
              "Scheduling work automated (%)",
            ].map((label, i) => (
              <label key={i}>
                <span className="between">
                  {label}
                  <b>{values[i]}</b>
                </span>
                <input
                  type="range"
                  min={0}
                  max={[1000, 60, 150, 100][i]}
                  value={values[i]}
                  onChange={(e) =>
                    set(values.map((v, j) => (i === j ? +e.target.value : v)))
                  }
                />
              </label>
            ))}
          </div>
          <div className="savings stack" aria-live="polite">
            {[
              "Monthly hours saved",
              "Monthly staff time value",
              "Annual staff time value",
            ].map((label, i) => (
              <div key={i}>
                {label}
                <h2>
                  {
                    [
                      hours.toFixed(1),
                      money(hours * cost),
                      money(hours * cost * 12),
                    ][i]
                  }
                </h2>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-6">
          Monthly hours saved = requests × minutes × automated share ÷ 60.
          Multiply unrounded hours by hourly cost for monthly savings, then by
          12 for annual savings. Time freed up may not translate into cash
          savings.
        </p>
      </section>
      <a
        className="textlink"
        href="https://shahmirsindhudev.vercel.app/"
        target="_blank"
        rel="noopener noreferrer"
      >
        Discuss implementation with Shahmir Sindhu <ArrowUpRight size={18} />
      </a>
    </main>
  );
}
