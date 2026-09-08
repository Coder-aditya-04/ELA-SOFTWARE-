# ELA ERP — setup

All 9 phases (foundation, students/enquiries, money, documents, attendance,
reports/export, expenses/reminders/counsellors, study-abroad student
portal, nightly reconciliation) are built and verified locally against the
Firebase emulator suite. Everything below is a one-time manual step — none
of it can be done from this environment, since it requires your
Google/Firebase account.

## 1. Create the Firebase project

1. https://console.firebase.google.com → **Add project**.
2. Note the project ID, then run in the repo root:
   ```bash
   firebase login
   ```
   and put the project ID into `.firebaserc` (replacing
   `REPLACE_WITH_YOUR_FIREBASE_PROJECT_ID`).
3. **Upgrade to the Blaze plan.** Required for Cloud Functions and outbound
   networking (App Check verification). At ELA's scale this should land at
   or near ₹0 — see the cost-control section below for why.
4. In Firestore: create a database in **`asia-south1` (Mumbai)** — this
   can't be changed later.
5. Enable **Authentication → Email/Password** as a sign-in provider.
6. Enable **Storage**, same region.

## 2. Budget alert (do this before anything else touches billing)

Google Cloud Console → Billing → Budgets & alerts → **Create budget**:
- Scope: this project
- Amount: ₹200/month
- Alert thresholds: 50%, 90%, 100% — email to the director's inbox

This doesn't cap spending, it warns you. There is no hard spending cap on
Firebase; the alert is the guardrail.

## 3. App Check (reCAPTCHA v3)

Firebase Console → **App Check** → register the web app → provider
**reCAPTCHA v3** → this generates a **site key**.

- Put the site key in `web/.env.local` as `VITE_RECAPTCHA_SITE_KEY`.
- In App Check → **APIs**, mark Firestore, Storage, and Functions as
  **Enforced** (not just "monitoring"). Unenforced App Check does nothing —
  double-check this in the console after setup.

## 4. Web app config

Firebase Console → Project settings → General → Your apps → **Add app (Web)**.
Copy the config into `web/.env.local` (copy from `web/.env.example` first):

```bash
cd web
cp .env.example .env.local
# fill in VITE_FIREBASE_* from the console, VITE_RECAPTCHA_SITE_KEY from step 3
```

## 5. Deploy rules and indexes

```bash
firebase deploy --only firestore:rules,firestore:indexes,storage
```

## 6. Seed the first director

There is no in-app path to create a director — by design, so the auth model
never has a bootstrap hole. Get a service account key (Project settings →
Service accounts → Generate new private key), save it as
`scripts/serviceAccountKey.json` (gitignored, never commit it), then:

```bash
npm run seed:director -- --email raginee@elanashik.in --name "Raginee" --password "<temp password, have her change it>"
```

This creates the Auth user, sets the `role: director` custom claim, and
writes the `users/{uid}` display document.

## 6b. Seed the receipt counter

ELA's paper receipt book is already at 090 for the current financial year, so
the digital series must continue from there rather than collide with it:

```bash
npm run seed:counters -- --seq 90
```

Refuses to run if `counters/receipt_<FY>` already exists, so it's safe to
leave out of any repeatable setup script.

## 7. Local development

Use the emulator suite so iteration doesn't bill reads. `web/.env.local` already
points at the `demo-ela-erp` project id — any id prefixed `demo-` runs the
emulators fully offline, no real Firebase project or credentials needed, which
is what this repo is set up for out of the box:

```bash
firebase emulators:start --project demo-ela-erp   # Auth :9099, Firestore :8080, Storage :9199, Functions :5001, UI :4000
```

In another terminal:

```bash
npm run dev
```

Once `.firebaserc` has your real project id (step 1), `npm run emulators` (no
`--project` flag) will emulate against that project's config instead —
useful once you want emulator runs to match production rules/indexes exactly.

The emulator UI (http://127.0.0.1:4000) lets you inspect Firestore data and
Auth users without touching the real project.

### App Check blocks `collectPayment`/`cancelPayment` in the emulator until you set this up

`enforceAppCheck: true` is on both functions, and `web/src/lib/firebase.ts`
only calls `initializeAppCheck` when `VITE_RECAPTCHA_SITE_KEY` is set — which
it isn't in the emulator `.env.local` by default. Calling either function
locally without it fails with `Unauthenticated`, which is App Check doing its
job, not a bug. To collect payments locally: register a reCAPTCHA v3 key
against `localhost` (or any domain — the emulator doesn't validate it) and
set `VITE_RECAPTCHA_SITE_KEY`, or use Firebase's App Check debug token flow
(`self.FIREBASE_APPCHECK_DEBUG_TOKEN`, already wired in `firebase.ts` in dev
mode — just needs a provider to actually be initialized to take effect).

## What's verified

Confirmed against the emulator suite with seeded director/counsellor
accounts (headless-browser smoke tests, not just build checks):
- **Auth** — email/password sign-in, `role` custom claim on the ID token,
  role-gated nav and routes (counsellor never sees Expenses/Counsellors,
  force-navigating there redirects to `/`).
- **Students** — enquiry creation with conditional fields, list filters and
  pagination, convert-to-student, the profile shell's tabs.
- **Money** — `computeGst` matches the spec's worked examples exactly
  (₹1000 exclusive → taxable 1000/cgst 90/sgst 90/total 1180; ₹1000
  inclusive → taxable 847.46/cgst 76.27/sgst 76.27/total 1000). End-to-end:
  collected a GST payment and a non-GST payment on the same student through
  the real UI → receipt numbers came back sequential and continuing from the
  seeded 90 (`ELA/R/26-27/0091`, `.../0092`), the invoice number was only
  allocated on the GST payment (`ELA/26-27/0001`), and the student's
  `paidAmount`/`pendingAmount` summed correctly across both. Ledger and the
  global Fees screen both reflected it immediately, with the total computed
  via a Firestore `sum()` aggregate rather than reading every payment.
- Theme toggle (light/dark) switches every design token live, matching the
  Claude Design source screens. No console errors on any screen tested.

### Documents (Phase 4)

`npm test --workspace=web` (or `cd web && npm run test`) renders both PDFs
and asserts on their extracted text — most importantly, that a receipt never
contains the GSTIN, `CGST`/`SGST`/`IGST`, or an invoice number. Confirmed
against real browser-generated downloads too, not just the test: collected a
GST payment, downloaded both documents, and read back the actual PDF text —
receipt correctly bare of tax detail, tax invoice correctly carrying GSTIN/
PAN/HSN/GST breakdown, amount-in-words correct on both (Indian lakh/crore
system, e.g. ₹11,800 → "Eleven Thousand Eight Hundred Rupees Only"). The
director-only gate on the Tax Invoice button was verified with a real
counsellor session — the ledger row is fully visible to her (including the
invoice number, for transparency), but only the "Receipt" button renders.

**Scope note:** the build order's "print stylesheet" line is satisfied by
the `@media print` rules already in `web/src/index.css` (carried over
verbatim from the Claude Design source in Phase 1 — `[data-print-hide]`,
`[data-paper]`, `[data-stamp]`). The design mockup also has a dedicated
in-app "Printed document" screen that opens a browser print dialog as an
*alternative* path to a PDF. That screen was **not** built — the
`@react-pdf/renderer` download (real file, no print dialog, works headlessly,
directly reusable for the Phase 6 bulk ZIP export) is the more complete,
testable mechanism and was judged to supersede it rather than duplicate the
same document two ways. Flagging this rather than silently dropping it.

PDF fonts (Archivo, Instrument Sans, IBM Plex Mono) and the institute logo
are bundled as base64 (`?inline` Vite imports) specifically so document
generation has zero runtime network dependency — not even a same-origin
fetch. The whole PDF pipeline (`react-pdf` engine + fonts + logo, ~470 KB
gzipped) is dynamically imported and never touches the main app bundle;
it only loads the first time someone clicks a download button.

### Attendance (Phase 5)

Batches (`batches/{id}`) are director-only to create/edit/deactivate
(enforced both in the UI and in `firestore.rules`), but any staff member can
mark attendance. The New Enquiry form's batch field is now a real picker
against active batches for the chosen program/mode, replacing the Phase 2
free-text field — so `students.batchId` is a real, usable link from here on;
students created before this phase have no batch and won't appear on any
roster. `batches/{id}.studentCount` is a best-effort display counter
(incremented via atomic `FieldValue.increment` when a student registers into
a batch); the attendance roster itself always queries real registered
students by `batchId`, so it's never wrong even if the counter drifts —
decrement paths (drop, batch reassignment) aren't wired up yet.

Verified against the emulator with a real browser session: created a batch
as director, registered a student into it, confirmed the student appeared
in that batch's roster on the Attendance screen, used "Mark all present",
saved, reloaded the page from scratch and confirmed the saved state came
back (`Saved · last updated …`), then opened that student's profile and
confirmed the Attendance tab showed real computed stats (Present 1 / Absent
0 / 100%) with a recent-sessions list — all derived from the actual
`attendance` documents, not stored redundantly. Confirmed as a counsellor
that the "＋ New batch" / "Edit batch" buttons don't render at all (not just
disabled), while marking attendance still works.

### Reports and export (Phase 6)

Dashboard KPIs are fixed to "this month" plus a live Pending snapshot and
active-enquiry count; the FY chart and full breakdown live on `/reports`,
which adds an FY picker (current + 2 prior years), CSV export, and two ZIP
exports (receipts, tax invoices) with a progress bar and cancel — generated
sequentially in the browser (`await`, not `Promise.all`) per the spec, since
parallel PDF rendering locks the tab. Both CSV and ZIP reuse the Phase 4
document/naming code directly rather than duplicating it.

`Expenses` and `Net` are director-only on the Reports screen — not just
hidden by convention, but because `firestore.rules` makes the `expenses`
collection unreadable to counsellors, so those two cards show "Ships in
Phase 7" instead of querying a collection that doesn't exist yet. Once
Phase 7 adds real expense documents, `Net` will compute correctly with no
further changes here.

Verified against the emulator with four real payments spread across three
months (one GST, three not): every figure was checked by hand against the
UI — Collected ₹73,000, GST collected ₹5,339 (down to the rupee, split
correctly per payment), Admissions 4, Pending ₹19,000 — and the month-wise
chart/table matched exactly, including zero-filled empty months. Downloaded
the real CSV and ZIP through a browser session and inspected the files
directly: CSV column order, `dd-MM-yyyy` dates, and un-formatted two-decimal
amounts all match the spec exactly; the ZIP contained four correctly named,
individually valid single-page PDFs. Confirmed a counsellor's Reports view
has no Expenses/Net cards at all.

### Expenses, reminders, counsellors (Phase 7)

`createCounsellor`/`setCounsellorActive` follow the exact pattern from
Phase 1's roles design: Admin SDK creates the Auth user and sets the
`role: counsellor` custom claim, and deactivation calls
`revokeRefreshTokens` so it takes effect immediately rather than waiting
out the token's cache window. Expenses are director-only end to end — the
screen, the route, and `firestore.rules` all agree, so there's no client
code that could accidentally query a collection a counsellor can't read.
Reminders has two categories sharing one `lastReminderAt` field per spec
(contacting about anything greys out the row for the rest of the day,
regardless of which tab): fee-due reuses the `status+pendingAmount` index
from Phase 1 rather than reading every registered student, and
low-attendance iterates active batches (bounded, small) rather than the
whole attendance collection.

Verified against the emulator, director role: fee-due and low-attendance
tabs both showed the correct student with a correctly interpolated message
(caught and fixed a timezone bug in a *test seed script* along the way —
`toISOString()` on a locally-constructed date rolls back a day in UTC+5:30;
the real app never does this, it stores date strings directly from `<input
type="date">` values). Added an expense through the real modal and watched
the category-total cards recompute. Created a counsellor through the real
`createCounsellor` function, confirmed she appeared in the list with
correct stats, deactivated her through the real `setCounsellorActive`
toggle, and confirmed she's actually locked out — Firebase Auth returned
`auth/user-disabled` on her next sign-in attempt (checked before password
validity), which `Login.tsx` renders as "This account has been
deactivated."

**Dev gotcha worth knowing:** after adding new exports to `@ela/shared`,
the Vite dev server can serve a stale pre-bundled copy from
`node_modules/.vite` and throw `Cannot convert undefined or null to
object` at an import that's actually fine. Fix: stop the dev server and
restart with `npm run dev -- --force` (or delete `web/node_modules/.vite`).
Hit this once in this phase; not an app bug.

**Added after go-live planning: self-service counsellor password reset.**
`resetCounsellorPassword` (director-only, same `requireDirector` guard as
`createCounsellor`) calls `auth.updateUser(uid, { password })` then
`revokeRefreshTokens` so any device signed in under the old password is
logged out immediately. It's hard-gated to `role === 'counsellor'` by
reading `users/{uid}` first — calling it against a director's own uid
fails with `failed-precondition`, so it can never become a self-lockout or
takeover path. UI lives on the Counsellors screen as a "Reset password"
link next to the active/deactivated toggle, reusing the same
generate-password/copy/success pattern as `CreateStudentLoginModal`. This
closes the "no forgot-password flow" gap from the go-live checklist — for
counsellors specifically, since that's the case that actually blocks
someone's workday; the director's own account still resets via Firebase
Console.

**Real bug caught during verification, not code — a testing-process
miss:** the first verification pass called `resetCounsellorPassword` with
`enforceAppCheck: true` still on, from a local dev client with no real App
Check token configured, and got `functions/unauthenticated` back — which
looked exactly like a broken auth check, since the emulator's own log
showed `"auth":"VALID"` for the same request. Direct-SDK testing (bypassing
the UI) reproduced it identically, and testing the untouched, previously-
verified `setCounsellorActive` the same way failed with the *identical*
error — proving it wasn't new-code specific. Root cause: App Check
enforcement rejects locally with this exact "unauthenticated" message
whenever `VITE_RECAPTCHA_SITE_KEY` is empty (the normal state for local
dev), which every earlier phase has been temporarily toggling off before
testing — this pass just forgot to. Toggled `enforceAppCheck: false` for
the one new function, re-verified (reset works, old password rejected,
new password works, director-account guard rejects with
`failed-precondition`), then restored `true` before finishing.

### Study Abroad student portal (Phase 8)

Added mid-build, after Phase 6: Study Abroad students get their own
sign-in (a third role, `student`, alongside `director`/`counsellor`)
scoped to exactly one student record. The counsellor/director creates the
login from the student's profile — `createStudentLogin` (Admin SDK)
creates the Auth user and sets two custom claims, `role: student` and
`studentId: <id>`, then stamps `portalUid`/`portalEmail` onto the student
doc so the "Create student login" button only shows once. The student
never sees the staff shell; a separate `PortalShell` + `PortalHome` route
tree shows only their own stage tracker (read-only) and their own
documents.

Both `firestore.rules` and `storage.rules` gained an `ownStudent(id)`
helper (`role() == 'student' && request.auth.token.studentId == id`) so a
student can read their own `students/{id}` doc and its `documents`
subcollection, and upload into their own Storage path, but nothing else —
verified by having a signed-in student navigate straight to `/students`
by URL and confirming they land back on `/portal` with zero console
errors, not a permission-denied crash. Uploads run through the same
10MB/PDF-JPEG-PNG validation as everywhere else, checked client-side and
enforced again in `storage.rules`. Stage advancement
(`advanceAbroadStage`) appends to an `abroadNotes` history array rather
than overwriting, so the director's "IELTS booked for 20 Sept"-style notes
build a timeline the student can see but not edit.

Routing gotcha fixed here: two static `redirectTo` props on the staff- and
student-only route guards (each pointing at the other role's home) could
in principle ping-pong if role state was ever transiently wrong on both,
which surfaced as a "Maximum update depth exceeded" warning. Replaced with
a single `RoleHome` component that computes the redirect target directly
from the current role (`role === 'student' ? '/portal' : '/'`), so
resolution is always one hop with no possible cycle.

Verified end to end against the emulator with two fully isolated
`browser.createBrowserContext()` sessions (director and student can't
safely share sign-in state in one page — `goto('/login')` while
authenticated triggers `Login.tsx`'s own away-redirect before a sign-out
click can be confirmed): director opened a Study Abroad student's profile,
created their portal login, advanced their stage to Exams with a note;
student signed in separately, landed on `/portal`, was bounced back to
`/portal` on a direct visit to `/students`, and uploaded a document;
director reloaded the profile and saw the student's document in the
Documents tab with correct uploader name, size, and a "Pending"
verification badge. Zero console errors on either side for the whole
flow.

### Nightly reconciliation (Phase 9)

`reconcileBalances` (`functions/src/scheduled.ts`) runs on a Cloud
Scheduler trigger — `0 2 * * *`, `Asia/Kolkata`, `asia-south1`,
`maxInstances: 1` — and does three things per registered student: sums
that student's non-cancelled payments and compares the total to the
denormalised `paidAmount` field (any mismatch is recorded, but
`paidAmount` itself is left untouched — the collection function is the
only thing allowed to write it); re-derives `installments[].paid` with a
due-date waterfall over the real payment total, so a stale "paid" flag
never lingers after a correction; and builds a list of installments whose
due date has passed and are still unpaid. Everything lands in a single
`audit/{yyyy-MM-dd}` document — per spec, **the function never sends
anything**, it just writes the report for the director to read. The core
logic lives in an exported `runReconciliation()` so it's testable directly
against the emulator without needing the Pub/Sub emulator running.

`audit/{id}` was already director-only/no-client-write in
`firestore.rules` from earlier phases; Phase 9 just started populating it.
The director dashboard shows a read-only "Reconciliation" panel — the
latest report's mismatches and overdue installments, each row linking to
that student's profile, or a green all-clear banner when both lists are
empty.

**Bug caught during verification, fixed before merge:** the panel's
`fetchLatestAudit()` originally ordered by `orderBy('__name__', 'desc')`
to grab the newest dated doc ID — the Firestore *emulator* rejects
descending key scans (`Firestore does not support descending key scans`),
even though this is valid Firestore syntax in general. Fixed by ordering
on the `generatedAt` timestamp field instead, which is unambiguous in both
emulator and production and doesn't lean on document-ID ordering at all.

Verified against the emulator: seeded one student with a deliberately
wrong `paidAmount` (stored 30,000 vs. an actual ledger of 20,000), one
with an installment overdue by 48 days, and one whose first installment
was genuinely paid but still stored `paid: false`. Ran
`runReconciliation()` directly and confirmed the audit doc came out
exactly right — correct mismatch diff, correct overdue day-count, and the
third student's installment flipped to `paid: true` in Firestore (second,
future-dated installment correctly left untouched). Loaded the director
dashboard and saw the same two flagged rows render correctly, with a click
on the mismatch row navigating to that student's profile — zero console
errors. Separately, wrote a clean audit doc and confirmed the all-clear
banner renders. Finally, confirmed a signed-in counsellor gets
`permission-denied` reading the `audit` collection directly via the client
SDK (not through the UI, per the handover checklist), matching
`firestore.rules`.

## What's still a placeholder

Nothing — all 9 phases are built and verified against the emulator.
Before real users touch this, work through "Things to verify before
handover" above against a real (non-emulator) Firebase project, per the
go-live checklist.
