# Implementation proposal for NeuroSpa

## Recommended scope

1. **Confirm the workflow with Dr. Elahi and a scheduler.** Walk through one new consultation and one international second opinion. Decide which visits need review, where patient location is checked, who can cancel, when payment is due and which system owns the calendar. Verify follow-up eligibility and durations. Review the proposed copy, brand usage and accessibility with the practice.
2. **Pilot a request queue at the California office.** Start with the already advertised virtual consultation types, patient-zone and Pacific previews, staff approval, versioned consent and a staff work list. Support phone-assisted requests and exceptions. Ship behind authentication in a test environment with synthetic cases and reconcile every request with the authoritative schedule before opening a limited pilot.
3. **Add integrations once contracts and interfaces are verified.** Confirm BestDoc, LeadConnector, Power2Patient and Zoom responsibilities with vendors. Use approved APIs or documented handoffs for scheduling, consent, portal registration and televisit launch. Check supported identifiers, webhooks, sandbox availability, rate limits and appropriate agreements. Do not scrape a portal or duplicate a chart. Keep records and video in the approved systems. Scope hosted payment separately. Introduce opt-in reminders and verified self-service changes after reconciliation works.
4. **Validate the outcome.** Compare scheduling touches, time to confirmation, request completion and failed notifications against an agreed baseline. Include patient and staff feedback, keyboard and screen-reader testing, uptime monitoring, rollback and staff training before expansion.

## Required before handling real information

- Involve privacy, security, clinical and legal owners. Assess applicable HIPAA, state and international obligations, licensure at the patient's location, identity and age checks, accessibility, consent language, retention and data residency. Obtain required vendor agreements and BAAs covering each relevant service. Review hosting separately from this public demo.
- Use verified patient identities, staff SSO and MFA, role-based least privilege and server-enforced access to each record. Plan secure recovery and session expiry. Separate production, staging and training.
- Use approved healthcare infrastructure, TLS, encrypted databases and backups, managed keys, secrets rotation, restore drills and protected audit logging of consent versions, access and changes. Minimize stored data. Keep sensitive content out of URLs, browser storage, telemetry and routine logs. Define incident response, access reviews and deletion procedures.
- Reserve appointments transactionally with a single source of truth. Recheck notice, overlap, buffers and capacity on the server. Store UTC instants and IANA zones, test daylight transitions, expire holds and deduplicate requests. Reconcile provider changes, conflicts and failures in a staff queue.
- Verify channels, consent and opt-out rules. Send minimal messages through vetted providers using a durable queue, cancellation on reschedule, idempotency, retry limits and delivery monitoring. Use expiring authenticated links, protected calendar exports and accessible fallbacks. No sensitive details in general-purpose notifications.
- Conduct independent security and accessibility review, test with staff, obtain clinic approval and remove all demo shortcuts, seed data and unauthenticated navigation before launch.

The sample app has no authentication, production backend, live patient information, real consent, billing, delivery, clinical video or access to the clinic. It makes no compliance representation.
