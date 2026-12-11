# Phase 9: Integrate with the real backend

Goal: run register → login → search → borrow → renew → return → fine → pay on the real API,
and write down everything the backend does differently from `spec/library-openapi-spec.yaml`.
Never edit the spec. Fix the app, or log the difference below.

## 1. Ask the backend group for these (one message)

- [ ] The real base URL. The spec's server is `http://localhost:3000/v1`; the mock has no `/v1`.
- [ ] CORS: does it allow requests from `http://localhost:5173`? (If not, see step 5.)
- [ ] One seeded **member** and one seeded **librarian**: email and password for each.
- [ ] A member who has an **unpaid fine** (a fine needs an overdue loan, so it has to be seeded).
- [ ] At least one book with `availableCopies > 0`, and one with `0` (to test Reserve).
- [ ] A phone number that works with the M-Pesa sandbox, in `2547XXXXXXXX` format.
- [ ] Is the AI service running? (`/ai/*`, email and SMS can answer 503 when it is not. The app handles that.)

## 2. Point the app at it

Edit `.env.production`:

    VITE_API_BASE_URL=<real base URL>

Then run the site against it (this uses `.env.production`):

    npm run dev:real

Use `npm run dev` for the mock again. Change nothing else.

## 3. Run the journey script (fast, finds spec differences for you)

    API_BASE_URL=<real base URL> npm run flow

On Windows PowerShell:

    $env:API_BASE_URL="<real base URL>"; npm run flow

Add the seeded accounts and the payment phone to go further:

    MEMBER_EMAIL=... MEMBER_PASSWORD=... LIBRARIAN_EMAIL=... LIBRARIAN_PASSWORD=... PAY_PHONE=2547XXXXXXXX

What it does: health, register (or uses your seeded member), login, books with every sort
the catalog offers, borrow, renew, return, fines, notifications, a member being blocked from
librarian endpoints, the AI endpoints, and the librarian checks. For every reply it checks the
status code is documented in the spec and that required fields, types and enum values match.

It prints PASS, MISMATCH (worked, but differs from the spec), WARN, FAIL and SKIP, and saves
`docs/integration-report.md`. SKIP means it could not test something (for example no unpaid
fine); the reason is printed. Copy the "Differences from the spec" list into the log in step 6.

## 4. Walk the same journey by hand in the browser

With `npm run dev:real`:

1. `/register`: create an account (try "Verify enrollment"). Registering the same regNo again must show "already registered" (409).
2. `/login`: log in. Refresh the page: you must stay logged in.
3. Catalog: search, filter by category, try every sort option, change page. Check the URL keeps the filters.
4. Open a book with free copies: **Borrow**. Open a book with 0 copies: **Reserve**.
5. My Loans: **Renew** (a second renew should show the 409 message), then **Return**.
6. My Fines: **Pay**, enter the phone, wait for "Check your phone", enter the PIN, and see the fine become paid.
7. Log in as the librarian: Books (add, edit, delete a book with a loan: 409), Members, All Loans, Fines Calculator, Send Notification, Demand Forecast.
8. AI Search, Recommended for you, the chat button.
9. Log out: the token is gone and `/` sends you to `/login`.

## 5. If the browser shows a CORS error

The backend must allow `http://localhost:5173`. If it will not, use the dev proxy instead
(it only works in `npm run dev:real`, not in a production build). Create `.env.production.local`
(ignored by Git) with:

    VITE_API_BASE_URL=/api
    DEV_PROXY_TARGET=<real base URL>

Restart `npm run dev:real`. The browser now talks to Vite, and Vite talks to the backend.
Ask the backend group for real CORS before the demo, because the proxy does not exist in production.

## 6. Mismatch log (fill in from the script and the manual run)

| # | Where (endpoint / screen) | Spec says | Backend does | What I did |
| - | ------------------------- | --------- | ------------ | ---------- |
| 1 |                           |           |              |            |

Where fixes go: request and response handling lives in `src/api/*.ts` and
`src/api/client.ts` (error messages). Adapt the app there. Do not edit `spec/`.
Regenerate types only if the lecturer or backend group changes the spec: `npm run gen:api`.

## 7. Things this app assumes. Check each one against the real server

- **Sort values.** The spec only says "field name, `-` for descending", so the catalog uses `title`, `-title`, `publishedYear`, `-publishedYear`. The script tests all four.
- **"My data" filtering.** The spec has no `memberId` filter on reservations, fines or notifications, so the app fetches the list and filters by `memberId` itself. The spec says `/fines` shows members only their own. The script reports it if other members' rows come back.
- **Token.** Stored in `localStorage`, sent as `Authorization: Bearer <token>`. Any 401 outside login clears it and goes to `/login`. Ask how long a token lives.
- **Roles.** `role` is `member` or `librarian`. The app hides librarian pages by role, and the server must also refuse them (the script checks a member gets 403).
- **Phone format.** M-Pesa payments send `2547XXXXXXXX`.
- **Renew.** A 409 is shown as the server's message ("limit reached" or similar).
- **Dates.** `dueDate`, `borrowedAt`, `issuedAt` and `sentAt` are read as ISO dates.
