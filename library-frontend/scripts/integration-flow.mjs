// Runs the whole student journey against ANY base URL and checks every reply against
// the OpenAPI spec (documented status codes, required fields, types, enums).
//
//   API_BASE_URL=http://localhost:3000/v1 npm run flow
//
// Optional environment variables:
//   MEMBER_EMAIL / MEMBER_PASSWORD   use a seeded member instead of registering a new one
//   LIBRARIAN_EMAIL / LIBRARIAN_PASSWORD   also run the librarian checks
//   PAY_PHONE=2547XXXXXXXX           start an M-Pesa payment if the member has an unpaid fine
//
// It writes docs/integration-report.md. Nothing here edits the spec.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { parse } from 'yaml'

const BASE = (process.env.API_BASE_URL ?? 'http://localhost:3000/v1').replace(/\/$/, '')
const spec = parse(readFileSync(new URL('../spec/library-openapi-spec.yaml', import.meta.url), 'utf8'))
const stamp = Date.now()

/* ---------- Tiny schema checker (enough for this spec) ---------- */
const ref = (r) => r.replace('#/', '').split('/').reduce((o, k) => o?.[k], spec)

function resolve(schema) {
  if (!schema) return {}
  if (schema.$ref) return resolve(ref(schema.$ref))
  if (schema.allOf) {
    const parts = schema.allOf.map(resolve)
    return {
      ...Object.assign({}, ...parts),
      type: 'object',
      required: parts.flatMap((p) => p.required ?? []),
      properties: Object.assign({}, ...parts.map((p) => p.properties ?? {})),
    }
  }
  return schema
}

function typeOk(type, v) {
  if (type === 'integer') return Number.isInteger(v)
  if (type === 'number') return typeof v === 'number'
  if (type === 'string') return typeof v === 'string'
  if (type === 'boolean') return typeof v === 'boolean'
  if (type === 'array') return Array.isArray(v)
  if (type === 'object') return v !== null && typeof v === 'object' && !Array.isArray(v)
  return true
}

function validate(schema, value, path, out) {
  const s = resolve(schema)
  if (value === null || value === undefined) {
    if (value === null && !s.nullable) out.push(`${path}: is null but the spec does not allow null`)
    return
  }
  if (s.type && !typeOk(s.type, value)) {
    out.push(`${path}: expected ${s.type}, got ${Array.isArray(value) ? 'array' : typeof value}`)
    return
  }
  if (s.enum && !s.enum.includes(value)) out.push(`${path}: "${value}" is not one of ${s.enum.join(', ')}`)
  if ((s.format === 'date' || s.format === 'date-time') && Number.isNaN(Date.parse(value))) {
    out.push(`${path}: "${value}" is not a valid ${s.format}`)
  }
  if (s.type === 'object' || s.properties) {
    for (const key of s.required ?? []) if (!(key in value)) out.push(`${path}.${key}: required but missing`)
    for (const [key, sub] of Object.entries(s.properties ?? {})) {
      if (key in value) validate(sub, value[key], `${path}.${key}`, out)
    }
  }
  if (s.type === 'array') value.slice(0, 3).forEach((item, i) => validate(s.items, item, `${path}[${i}]`, out))
}

/* ---------- HTTP + reporting ---------- */
const steps = []
const mismatches = []

async function http(method, path, { body, token } = {}) {
  let res
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch (err) {
    return { status: 0, data: undefined, error: String(err.cause?.code ?? err.message) }
  }
  const text = await res.text()
  let data
  try {
    data = text ? JSON.parse(text) : undefined
  } catch {
    data = text
  }
  return { status: res.status, data }
}

/**
 * specPath: the path as written in the spec (e.g. "/loans/{loanId}/renew").
 * expect:   statuses that count as success for this step.
 * warn:     statuses that are fine but worth a note (e.g. 503 for AI).
 */
async function step(name, method, path, specPath, { body, token, expect = [200], warn = [] } = {}) {
  const r = await http(method, path, { body, token })
  const problems = []
  const op = spec.paths?.[specPath]?.[method.toLowerCase()]

  if (r.status === 0) {
    steps.push({ name, result: 'FAIL', note: `cannot reach ${BASE} (${r.error})` })
    return r
  }

  let result = expect.includes(r.status) ? 'PASS' : warn.includes(r.status) ? 'WARN' : 'FAIL'
  let note = `${method} ${path} -> ${r.status}`
  if (result === 'FAIL') {
    const msg = r.data?.message ? ` "${r.data.message}"` : ''
    note += `, expected ${expect.join('/')}.${msg}`
  }

  if (!op) {
    problems.push(`${method} ${specPath} is not in the spec`)
  } else {
    const documented = op.responses ?? {}
    const entry = documented[String(r.status)] ?? documented.default
    if (!entry) problems.push(`status ${r.status} is not documented for ${method} ${specPath}`)
    else {
      const json = (entry.$ref ? ref(entry.$ref) : entry).content?.['application/json']?.schema
      if (json && r.data !== undefined) validate(json, r.data, 'body', problems)
    }
  }
  if (problems.length) {
    mismatches.push(...problems.map((p) => `${name} (${method} ${specPath}): ${p}`))
    if (result === 'PASS') result = 'MISMATCH'
  }
  steps.push({ name, result, note, problems })
  return r
}

const skip = (name, why) => steps.push({ name, result: 'SKIP', note: why })
const rows = (d) => (Array.isArray(d) ? d : (d?.data ?? []))

/* ---------- The journey ---------- */
await step('health', 'GET', '/health', '/health')

// Member: register (or use a seeded account) -> login
let memberEmail = process.env.MEMBER_EMAIL
let memberPassword = process.env.MEMBER_PASSWORD
let registeredId
let journeyLoanId // the loan created above, reused by the librarian fine calculator
if (!memberEmail) {
  memberEmail = `flow.${stamp}@example.com`
  memberPassword = 'Test@12345'
  const reg = await step('register', 'POST', '/members', '/members', {
    expect: [201],
    body: {
      regNo: `TEST/${stamp}`.slice(0, 30),
      fullName: 'Flow Test',
      email: memberEmail,
      phone: '254700000000',
      password: memberPassword,
      memberType: 'student',
    },
  })
  registeredId = reg.data?.id
} else {
  skip('register', 'using the seeded member from MEMBER_EMAIL')
}

const login = await step('login (member)', 'POST', '/auth/login', '/auth/login', {
  body: { email: memberEmail, password: memberPassword },
})
const token = login.data?.token
const me = login.data?.memberId
if (login.status === 200 && registeredId !== undefined && me !== registeredId) {
  mismatches.push(`login: memberId ${me} differs from the id returned by register (${registeredId})`)
}
if (login.status === 200 && login.data?.role !== 'member') {
  mismatches.push(`login: this account's role is "${login.data?.role}", expected "member" for the member journey`)
}

if (!token) {
  skip('rest of the member journey', 'no token, so the steps that need a login were skipped')
} else {
  await step('categories (public)', 'GET', '/categories', '/categories')
  await step('profile', 'GET', `/members/${me}`, '/members/{memberId}', { token })

  // The sort values the catalog dropdown uses. The spec only says "field name, - for descending".
  for (const sort of ['title', '-title', '-publishedYear', 'publishedYear']) {
    await step(`books sort=${sort}`, 'GET', `/books?limit=5&sort=${encodeURIComponent(sort)}`, '/books', { token })
  }
  const list = await step('search books', 'GET', '/books?limit=50&q=', '/books', { token })
  const free = rows(list.data).find((b) => (b.availableCopies ?? 0) > 0)

  let loanId
  if (!free) {
    skip('borrow / renew / return', 'no book with free copies. Ask the backend group to seed one.')
  } else {
    await step('book detail', 'GET', `/books/${free.id}`, '/books/{bookId}', { token })
    const borrow = await step('borrow', 'POST', '/loans', '/loans', {
      token,
      expect: [201],
      body: { bookId: free.id, memberId: me },
    })
    loanId = borrow.data?.id
    journeyLoanId = loanId
    if (loanId) {
      const mine = await step('my active loans', 'GET', `/loans?memberId=${me}&status=active&limit=100`, '/loans', { token })
      if (!rows(mine.data).some((l) => l.id === loanId)) {
        mismatches.push('my active loans: the new loan is missing from GET /loans?memberId=<me>&status=active')
      }
      await step('renew', 'POST', `/loans/${loanId}/renew`, '/loans/{loanId}/renew', { token })
      await step('return', 'POST', `/loans/${loanId}/return`, '/loans/{loanId}/return', { token })
    }
  }

  // Fines. The spec says members only see their own; the app also filters by memberId itself.
  const fines = await step('my fines', 'GET', '/fines?limit=100', '/fines', { token })
  const allFines = rows(fines.data)
  const foreign = allFines.filter((f) => f.memberId !== undefined && f.memberId !== me)
  if (foreign.length) {
    mismatches.push(`my fines: ${foreign.length} fine(s) belong to other members. The server is not scoping /fines to the caller`)
  }
  const unpaid = allFines.find((f) => f.memberId === me && f.status === 'unpaid')
  if (!unpaid) {
    skip('pay a fine', 'this member has no unpaid fine. A fine needs an overdue loan: ask for a seeded one.')
  } else if (!process.env.PAY_PHONE) {
    skip('pay a fine', `fine #${unpaid.id} is unpaid. Set PAY_PHONE=2547XXXXXXXX to start an M-Pesa payment.`)
  } else {
    await step('pay a fine (M-Pesa)', 'POST', '/payments/mpesa/initiate', '/payments/mpesa/initiate', {
      token,
      expect: [202],
      body: { fineId: unpaid.id, phone: process.env.PAY_PHONE },
    })
  }

  const nres = await step('notifications', 'GET', '/notifications?limit=100', '/notifications', { token })
  const notifs = rows(nres.data)
  if (notifs.some((n) => n.memberId !== undefined && n.memberId !== me)) {
    mismatches.push('notifications: other members\' notifications are returned. The server is not scoping /notifications')
  }

  // Role enforcement: a member must not reach librarian endpoints.
  await step('members list as a member (must be blocked)', 'GET', '/members?limit=5', '/members', { token, expect: [403] })

  // AI. 503 is allowed: the UI shows "Service unavailable, try again".
  await step('ai search', 'GET', '/ai/search?q=python', '/ai/search', { token, warn: [503] })
  await step('ai recommendations', 'GET', `/ai/recommendations/${me}`, '/ai/recommendations/{memberId}', { token, warn: [503] })
  await step('ai chat', 'POST', '/ai/chat', '/ai/chat', { token, warn: [503], body: { message: 'What are the opening hours?' } })
}

// Librarian
if (process.env.LIBRARIAN_EMAIL) {
  const lib = await step('login (librarian)', 'POST', '/auth/login', '/auth/login', {
    body: { email: process.env.LIBRARIAN_EMAIL, password: process.env.LIBRARIAN_PASSWORD ?? '' },
  })
  const lt = lib.data?.token
  if (lib.status === 200 && lib.data?.role !== 'librarian') {
    mismatches.push(`login (librarian): role is "${lib.data?.role}", expected "librarian"`)
  }
  if (lt) {
    await step('members list', 'GET', '/members?limit=5', '/members', { token: lt })
    await step('all loans', 'GET', '/loans?limit=5', '/loans', { token: lt })
    await step('fine calculator', 'POST', '/fines/calculate', '/fines/calculate', { token: lt, body: { loanId: journeyLoanId ?? 1 }, warn: [404] })
    await step('demand forecast', 'GET', '/ai/forecast/demand?horizonDays=30', '/ai/forecast/demand', { token: lt, warn: [503] })
  }
} else {
  skip('librarian checks', 'set LIBRARIAN_EMAIL and LIBRARIAN_PASSWORD to run them')
}

/* ---------- Report ---------- */
const icon = { PASS: 'PASS    ', MISMATCH: 'MISMATCH', WARN: 'WARN    ', FAIL: 'FAIL    ', SKIP: 'SKIP    ' }
for (const s of steps) console.log(`${icon[s.result]} ${s.name}${s.note ? `  (${s.note})` : ''}`)
const count = (r) => steps.filter((s) => s.result === r).length
console.log(
  `\n${count('PASS')} passed, ${count('MISMATCH')} with spec mismatches, ${count('WARN')} warnings, ${count('FAIL')} failed, ${count('SKIP')} skipped  (${BASE})`,
)
if (mismatches.length) {
  console.log('\nDifferences from the spec:')
  for (const m of [...new Set(mismatches)]) console.log(` - ${m}`)
}

mkdirSync(new URL('../docs/', import.meta.url), { recursive: true })
const md = [
  '# Integration report',
  '',
  `Base URL: \`${BASE}\`  `,
  `Run at: ${new Date().toISOString()}`,
  '',
  '| Step | Result | Detail |',
  '| --- | --- | --- |',
  ...steps.map((s) => `| ${s.name} | ${s.result} | ${(s.note ?? '').replace(/\|/g, '\\|')} |`),
  '',
  '## Differences from the spec',
  '',
  ...(mismatches.length ? [...new Set(mismatches)].map((m) => `- ${m}`) : ['None found by this run.']),
  '',
].join('\n')
writeFileSync(new URL('../docs/integration-report.md', import.meta.url), md)
console.log('\nReport saved to docs/integration-report.md')
process.exit(count('FAIL') ? 1 : 0)
