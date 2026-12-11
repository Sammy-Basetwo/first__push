# Kisii University Library: Frontend

React + Vite + TypeScript frontend for the Kisii University Library Management System.
The API contract is `spec/library-openapi-spec.yaml`. It is the single source of truth and is never edited here.

**Status:** all screens are built and run against the Prism mock. **They have not yet been verified against the real backend** (see [Still to do](#still-to-do)).

## Team and ownership

| Area               | Owner (name / group) |
| ------------------ | -------------------- |
| Frontend           | _fill in_            |
| Backend            | _fill in_            |
| Database           | _fill in_            |
| Lecturer / contact | _fill in_            |

## Install and run

You need Node 20+ and Git.

    npm install

Then use two terminals:

    npm run mock    # terminal 1: mock API on http://localhost:4010
    npm run dev     # terminal 2: the site on http://localhost:5173

| Command           | What it does                                           |
| ----------------- | ------------------------------------------------------ |
| `npm run build`   | Type-check and build into `dist/`                      |
| `npm run preview` | Serve the built site locally                           |
| `npm run gen:api` | Regenerate `src/api/schema.d.ts` from the spec         |
| `npm run dev:real`| Dev server using `.env.production` (real backend)      |

Stack: React, React Router, Tailwind CSS, axios, TanStack Query, lucide-react, Vitest, Testing Library.

## Switch between mock and real backend

The base URL comes only from `VITE_API_BASE_URL`.

| Target       | File               | Value                      | Start with         |
| ------------ | ------------------ | -------------------------- | ------------------ |
| Prism mock   | `.env.development` | `http://localhost:4010`    | `npm run dev`      |
| Real backend | `.env.production`  | `http://localhost:3000/v1` | `npm run dev:real` |

The mock has no `/v1` prefix. The real URL is not confirmed yet: replace it when the backend group gives it.
Restart the dev server after editing an `.env` file. `npm run build` bakes in the `.env.production` value.

For CORS errors and the dev proxy, see `docs/INTEGRATION.md`. A deployed build also needs the web server to return `index.html` for unknown paths.

## Screens and flows

| Who    | Screen               | Path                          | What you can do                                     |
| ------ | -------------------- | ----------------------------- | --------------------------------------------------- |
| Guest  | Login                | `/login`                      | Log in                                              |
| Guest  | Register             | `/register`                   | Create an account, verify enrollment                |
| Member | Home                 | `/`                           | Stats, recent loans, services, recommendations      |
| All    | Catalog              | `/catalog`                    | Search, filter, sort, page (kept in the URL)        |
| All    | Book details         | `/catalog/:bookId`            | Borrow, or reserve when no copy is free             |
| All    | AI Search            | `/ai-search`                  | Natural-language search                             |
| Member | My Loans             | `/my/loans`                   | Active / overdue / returned, renew, return          |
| Member | My Reservations      | `/my/reservations`            | List, cancel                                        |
| Member | Recommendations      | `/my/recommendations`         | Suggested books                                     |
| All    | My Fines             | `/fines`                      | Filter, pay with M-Pesa                             |
| All    | Payment History      | `/fines/history`              | Settled fines                                       |
| All    | Notifications        | `/notifications`              | Read-only list                                      |
| All    | Profile              | `/account/profile`            | View and edit details                               |
| All    | Chat widget          | floating button               | Ask the library assistant, see sources              |
| Lib.   | Librarian home       | `/`                           | Totals, latest loans, quick actions                 |
| Lib.   | Manage Books         | `/librarian/books`            | Add, edit, delete, ISBN auto-fill, suggest category |
| Lib.   | Members              | `/librarian/members`          | Register, view, edit, deactivate                    |
| Lib.   | All Loans            | `/librarian/loans`            | Filter, borrow for a member, renew, return          |
| Lib.   | Fines Calculator     | `/librarian/fines-calculator` | Calculate by loan number (does not charge)          |
| Lib.   | Categories, Authors  | `/librarian/categories`, `/librarian/authors` | List and create                     |
| Lib.   | Send Notification    | `/librarian/notify`           | Email or SMS                                        |
| Lib.   | Demand Forecast      | `/librarian/forecast`         | Advisory only                                       |

"All" means any logged-in user. "Lib." routes show "Access denied" to members.

## Tests

    npm test         # 17 unit and page tests, no server needed
    npm run smoke    # 29 endpoint calls; needs `npm run mock`
    npm run flow     # register-to-pay journey with spec checks; needs a server

`npm test` covers login success and failure, catalog search, borrow 409, the librarian-only route, AI chat, demand forecast and the error boundary.

`npm run flow` writes `docs/integration-report.md`. Against the mock, expect one failure (a member is not blocked from `/members`) and notes about unscoped fines and notifications, because Prism returns fixed examples and does not enforce roles.

## Demo (on the mock)

Prism does not remember changes: after borrow, renew, cancel or pay, the lists look the same. Names show as `string`, which is the mock's sample data.

### Accounts

| Role              | Mock                                  | Real backend: email | Real backend: password |
| ----------------- | ------------------------------------- | ------------------- | ---------------------- |
| Member            | any email and password                | _ask backend group_ | _ask backend group_    |
| Librarian         | console command below                 | _ask backend group_ | _ask backend group_    |

Do not commit real passwords to a public repository.

### 1. Member

1. Open `/register` and show the form and the "Verify" button.
2. Open `/login`, enter `demo@example.com` / `password123`. You land on the catalog.
3. Search, pick a category and a sort order, and point at the URL.
4. Open **Things Fall Apart** and press **Borrow this book**.
5. **My Loans**: press **Renew**, then **Return**.
6. **AI Search**: describe a book. Then open the chat button and ask a question.

### 2. Fines, reservations, notifications

The mock's samples belong to member `0`, but mock login returns member `1`, so these pages are empty after step 1.
Open the browser console (F12) on the site and run:

    localStorage.setItem('library.auth', JSON.stringify({token:'demo',memberId:0,role:'member'})); location.assign('/')

1. **Home**: the stats show a KES 30 fine and "Action Needed".
2. **My Fines**: **Pay**, enter `254712345678`, **Send prompt**. "Check your phone" appears. The mock never marks the fine paid, so after about 30 seconds the dialog offers **Check again**.
3. **My Reservations**: **Cancel** and confirm. Then open **Notifications**.

### 3. Librarian

    localStorage.setItem('library.auth', JSON.stringify({token:'demo',memberId:1,role:'librarian'})); location.assign('/')

Walk through Home, Manage Books (**Add book**, ISBN auto-fill, suggest category), Members, All Loans, Fines Calculator, Send Notification and Demand Forecast.

This console command works only because the mock does not check tokens. A real backend must reject it.
Press **Logout** when you finish.

On the real backend, skip the console commands and log in with the seeded accounts.

## Contract gaps and unclear items

To raise with the lecturer or backend group:

1. **"My data" scoping.** `/reservations`, `/fines` and `/notifications` have no `memberId` filter. The spec says members see only their own fines and notifications, but says nothing for reservations. The app also filters by `memberId` itself. Please scope all three server-side.
2. **No payment status.** Nothing reports the result of an M-Pesa request, so the app re-reads the fine for about 30 seconds.
3. **Creating fines.** `/fines/calculate` only calculates. No endpoint creates a fine, so ask when the backend does.
4. **Roles.** Several write operations (create category, create author, calculate fine, pay fine) list no 403. Confirm who may call them.
5. **Duplicate ISBN on edit.** `PUT /books/{bookId}` documents no 409.
6. **Sort values.** Only "field name, `-` for descending" is given. The app uses `title` and `publishedYear`.
7. **Unread notifications.** There is no read/unread field, so the header's red dot never shows.
8. **No search for members.** Librarian dropdowns load only the first 100 members.
9. **Sessions.** Token lifetime, refresh, logout and password reset are not defined. Registration does not require a password.
10. **Management.** No way to reactivate a member, or to edit or delete categories and authors.
11. **Server URL.** The spec has only `http://localhost:3000/v1`.

## Known limits of this frontend

- Client-side filtering reads at most 1,000 rows (10 pages of 100) per list. The librarian unpaid-fines total has the same cap.
- The borrow-for-member form offers the first 100 books, and the book form the first 100 authors.
- The token is kept in `localStorage`: simple, fine for a course project, readable by any script on the page.
- `POST /fines/{fineId}/pay` is not used; members pay through M-Pesa.
- The university logo is a placeholder (see `Sidebar.tsx` and `AuthCard.tsx`).

## Still to do

- [ ] Fill in the team table.
- [ ] Get the real base URL and seeded accounts (one member, one librarian, one unpaid fine).
- [ ] Run Phase 9 using `docs/INTEGRATION.md` and fill in its mismatch log.
- [ ] Check the layout on a real phone.
