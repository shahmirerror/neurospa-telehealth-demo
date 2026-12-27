# NeuroSpa telehealth concept

Independent demonstration developed by [Shahmir Sindhu](https://shahmirsindhudev.vercel.app/). This is a sales prototype using only fictional data. No patient registration, medical advice, live schedules, messages, records, video, payments or legally binding consent.

## Three-minute demonstration

1. At `/`, pick a time or open `/book`. Choose a video consultation and compare the same time in California and Tokyo. Choose a fictional profile, acknowledge the illustrative consent and confirm.
2. At `/confirmation`, preview an email, a reminder or the local calendar file. Switch to `/dashboard` in the floating toolbar and open the most recent booking. Search by reference at `/dashboard/appointments`.
3. Use `/manage` in the same browser to reschedule or cancel. Compare `/dashboard/calendar`. Change hours at `/dashboard/availability` or enable staff approval at `/dashboard/settings`. At `/overview`, adjust the illustrative time-savings assumptions. Reset Demo restores the sample schedule.

## Run

Use Node 22 or 24 and npm. Run `npm ci`, then `npm run dev`. For production use `npm run build` and `npm start -- -p 3100`. Deploy the project root to Vercel using the Next.js preset. No keys or server-side data store required.

Run `npm run check` and `npm run lint`. With the built app running at port 3100, run `npm test`. Set CHROMIUM to the local Chromium executable if it differs from /usr/bin/chromium. BASE_URL can target a different server. Run `node tests/capture.mjs` for six viewport sizes, written to ../screenshots.

## Design and limits

Next.js App Router, TypeScript, Tailwind, a local button variant and Radix dialogs, Lucide, Motion, React Hook Form, Zod, date-fns, date-fns-tz, Intl and Zustand. The coast is an original AI-generated illustration of the area, not documentary photography. The leaf mark is a concept. Fontsource packages provide locally served fonts with their license files.

The data model in lib/model.ts generates a rolling 60-day calendar and fictional visits. Availability is calculated from wall-clock clinic hours. Visits store absolute timestamps and a display zone. Reminders are derived from visits and notification preferences so old scheduled times disappear on a change. Settings apply to new reservations. Existing visit durations and instants stay intact. One browser origin shares state across tabs through local storage. Different devices and private sessions are independent. Storage is not a transactional backend and simultaneous edits can race. If storage is unavailable, state lasts only in memory. No analytics scripts are included.

[Research notes](docs/research.md) · [Recommended scope and production requirements](docs/production.md)
