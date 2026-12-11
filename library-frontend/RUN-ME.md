# Quick start (Windows / Mac / Linux)

Needs Node 20+ (check with `node -v`; get it from https://nodejs.org).
Open a terminal INSIDE this folder (the one that contains package.json).

## First time only

    npm install

## Daily work with the fake API (two terminals)

    npm run mock      # terminal 1, leave it running
    npm run dev       # terminal 2, then open http://localhost:5173

Mock login: any email and password. It always answers as a member.
For fines, reservations, notifications and librarian screens on the mock,
use the console commands in README.md ("Demo" section).

## Official linking with the real backend (when the other groups are ready)

1. Get the real API URL from the backend group.
2. Put it in `.env.production`:   VITE_API_BASE_URL=<real URL>
3. Run the site against it:       npm run dev:real
4. Run the checker (PowerShell):  $env:API_BASE_URL="<real URL>"; npm run flow
5. Follow docs/INTEGRATION.md and fill in its mismatch log.

## Other commands
    npm test          17 tests, no server needed
    npm run smoke     checks every endpoint on the mock (needs npm run mock)
    npm run build     production build into dist/
    npm run gen:api   regenerate API types if the spec changes
