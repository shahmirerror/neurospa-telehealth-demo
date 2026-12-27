"use client";
import { useState, useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  X,
  CalendarDays,
  UserRound,
  LayoutDashboard,
  ChartNoAxesCombined,
  RotateCcw,
  CalendarCheck,
  Clock3,
  Settings2,
  CalendarRange,
  ArrowUpRight,
} from "lucide-react";
import { initialize, useDemo } from "@/lib/store";
import { Modal } from "./ui";
import { MotionConfig } from "motion/react";

function Logo() {
  return (
    <Link className="logo" href="/">
      <svg viewBox="0 0 60 60" fill="none" aria-hidden="true">
        <path
          fill="#17684e"
          d="M29 55C26 35 8 39 2 19c-1 20 8 31 27 36M31 55c3-20 21-16 27-36 1 20-8 31-27 36"
        />
        <path
          fill="#77ae36"
          d="M30 47C29 33 18 30 18 19 18 11 27 5 30 1c4 6 12 10 12 19 0 9-8 14-10 22l-2-29z"
        />
        <path
          fill="#419163"
          d="M20 34C9 29 8 21 9 10c11 7 1 9 11 24M40 34c11-5 12-13 11-24-11 7-1 9-11 24"
        />
      </svg>
      <span>
        NeuroSpa<small>Brain Rejuvenation Centers</small>
      </span>
    </Link>
  );
}
const links = [
  ["Services", "/#services"],
  ["How It Works", "/#how"],
  ["Manage Appointment", "/manage"],
];
const adminLinks = [
  ["Overview", "/dashboard", LayoutDashboard],
  ["Calendar", "/dashboard/calendar", CalendarRange],
  ["Appointments", "/dashboard/appointments", CalendarCheck],
  ["Availability", "/dashboard/availability", Clock3],
  ["Settings", "/dashboard/settings", Settings2],
] as const;
function Header() {
  const [menu, toggle] = useState(false);
  return (
    <header>
      <div className="wrap between">
        <Logo />
        <button
          className="icon mobile"
          onClick={() => toggle(!menu)}
          aria-expanded={menu}
          aria-label="Navigation menu"
        >
          {menu ? <X /> : <Menu />}
        </button>
        <nav className={menu ? "show" : ""} onClick={() => toggle(false)}>
          {links.map(([name, url]) => (
            <Link key={url} href={url}>
              {name}
            </Link>
          ))}
          <Link className="btn" href="/book">
            <CalendarDays size={18} />
            Book Consultation
          </Link>
        </nav>
      </div>
    </header>
  );
}
function Toolbar({ path }: { path: string }) {
  const router = useRouter();
  const [reset, show] = useState(false);
  const tabs = [
    ["Patient Experience", "/", UserRound],
    ["Clinic Dashboard", "/dashboard", LayoutDashboard],
    ["Business Benefits", "/overview", ChartNoAxesCombined],
  ] as const;
  const temporary = useDemo((d) => d.temporary);
  return (
    <>
      <div className="tools">
        <nav aria-label="Demo navigation">
          {tabs.map(([name, url, Icon], i) => (
            <Link
              className={
                (
                  i === 0
                    ? !path.startsWith("/dashboard") && path !== "/overview"
                    : path.startsWith(url)
                )
                  ? "selected"
                  : ""
              }
              href={url}
              aria-label={name}
              key={url}
            >
              <Icon size={17} />
              <span>{name}</span>
              <b>{name.split(" ")[0]}</b>
            </Link>
          ))}
          <button aria-label="Reset Demo" onClick={() => show(true)}>
            <RotateCcw size={16} />
            <span>Reset Demo</span>
            <b>Reset</b>
          </button>
        </nav>
        <div role="note">
          Interactive concept demo · Sample data only
          {temporary && " · Session only"}
        </div>
      </div>
      {reset && (
        <Modal title="Reset demo?" close={() => show(false)}>
          <p>
            This will restore the sample schedule and remove your demo
            appointments and settings on this browser.
          </p>
          <div className="actions">
            <button className="outline" onClick={() => show(false)}>
              Keep changes
            </button>
            <button
              className="btn"
              onClick={() => {
                useDemo.getState().reset();
                show(false);
                router.push("/");
                document.getElementById("viewport")?.scrollTo(0, 0);
              }}
            >
              Reset Demo
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
function Footer() {
  return (
    <footer>
      <div className="wrap between">
        <div>Independent concept demo · No real appointments</div>
        <a
          href="https://shahmirsindhudev.vercel.app/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Independent concept developed by Shahmir Sindhu{" "}
          <ArrowUpRight size={15} />
        </a>
      </div>
    </footer>
  );
}
export default function Shell({ children }: { children: ReactNode }) {
  const path = usePathname(),
    ready = useDemo((d) => d.ready);
  useEffect(initialize, []);
  const content = (
    <>
      {ready || path === "/" ? (
        children
      ) : (
        <p role="status" className="loading">
          Preparing sample schedule…
        </p>
      )}
      <Footer />
    </>
  );
  return (
    <MotionConfig reducedMotion="user">
      <div id="viewport" key={path}>
        <a href="#main" className="skip">
          Skip to content
        </a>
        {path.startsWith("/dashboard") ? (
          <div className="admin">
            <aside>
              <Logo />
              <small>Clinic workspace</small>
              <nav>
                {adminLinks.map(([name, url, Icon]) => (
                  <Link
                    aria-current={path === url ? "page" : undefined}
                    href={url}
                    key={url}
                  >
                    <Icon size={19} />
                    {name}
                  </Link>
                ))}
              </nav>
            </aside>
            <div className="min-w-0">
              <div className="bar between">
                <span>
                  NeuroSpa <span className="muted"> / Clinic dashboard</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="avatar">AE</span>Dr. Elahi
                </span>
              </div>
              <div id="main">{content}</div>
            </div>
          </div>
        ) : (
          <>
            <Header key={path} />
            <div id="main">{content}</div>
          </>
        )}
      </div>
      <Toolbar path={path} />
    </MotionConfig>
  );
}
