// Calls every endpoint the app uses against the Prism mock and checks the fields
// the screens read. Usage:  npm run mock   (terminal 1)   then   npm run smoke
// The mock does not remember changes, so multi-step flows are checked step by step.
const BASE = process.env.API_BASE_URL ?? 'http://localhost:4010'
const AUTH = { Authorization: 'Bearer smoke-test' }

let failed = 0
const results = []

async function call(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...AUTH },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let data
  try {
    data = text ? JSON.parse(text) : undefined
  } catch {
    data = text
  }
  return { status: res.status, data }
}

/** expectStatus: the status the spec promises. fields: keys the UI reads from the reply. */
async function check(name, method, path, { body, status = 200, fields = [], list = false } = {}) {
  try {
    const { status: got, data } = await call(method, path, body)
    const problems = []
    if (got !== status) problems.push(`status ${got}, expected ${status}`)
    const sample = list ? (Array.isArray(data) ? data[0] : data?.data?.[0]) : data
    if (list && !(Array.isArray(data) || Array.isArray(data?.data))) problems.push('not a list')
    for (const f of fields) {
      if (sample == null || !(f in sample)) problems.push(`missing "${f}"`)
    }
    results.push({ name, ok: problems.length === 0, problems })
    if (problems.length) failed++
  } catch (err) {
    failed++
    results.push({ name, ok: false, problems: [`cannot reach ${BASE} (is "npm run mock" running?)`] })
  }
}

const book = ['id', 'title', 'availableCopies']

// Public
await check('health', 'GET', '/health', { fields: ['status'] })
await check('login', 'POST', '/auth/login', {
  body: { email: 'a@b.co', password: 'x' },
  fields: ['token', 'memberId', 'role'],
})
await check('register', 'POST', '/members', {
  status: 201,
  body: { regNo: 'CS/0001/2022', fullName: 'Test Student', email: 'a@b.co' },
  fields: ['id'],
})
await check('categories', 'GET', '/categories', { list: true, fields: ['id', 'name'] })
await check('authors', 'GET', '/authors?limit=100', { list: true, fields: ['id', 'name'] })
await check('verify enrollment', 'GET', `/external/students/verify?regNo=${encodeURIComponent('CS/0001/2022')}`, {
  fields: ['enrolled'],
})

// Catalog
await check('books list', 'GET', '/books?q=python&page=1&limit=12&sort=-title', { list: true, fields: book })
await check('book detail', 'GET', '/books/1', { fields: book })
await check('isbn lookup', 'GET', '/external/isbn/9780132350884', { fields: ['title'] })

// Member
await check('profile', 'GET', '/members/1', { fields: ['id', 'fullName', 'regNo', 'email'] })
await check('my loans', 'GET', '/loans?memberId=1&limit=100', { list: true, fields: ['id', 'bookId', 'status', 'dueDate'] })
await check('borrow', 'POST', '/loans', { status: 201, body: { bookId: 1, memberId: 1 }, fields: ['id', 'dueDate'] })
await check('renew', 'POST', '/loans/1/renew', { fields: ['dueDate'] })
await check('return', 'POST', '/loans/1/return', { fields: ['status'] })
await check('my reservations', 'GET', '/reservations?limit=100', { list: true, fields: ['id', 'bookId', 'status'] })
await check('reserve', 'POST', '/reservations', { status: 201, body: { bookId: 1, memberId: 1 }, fields: ['id'] })
await check('cancel reservation', 'DELETE', '/reservations/1', { status: 204 })
await check('my fines', 'GET', '/fines?limit=100', { list: true, fields: ['id', 'amount', 'status', 'memberId'] })
await check('pay with M-Pesa', 'POST', '/payments/mpesa/initiate', {
  status: 202,
  body: { fineId: 1, phone: '254712345678' },
  fields: ['checkoutRequestId'],
})
await check('notifications', 'GET', '/notifications?limit=100', { list: true, fields: ['id', 'message', 'memberId'] })

// Librarian
await check('members list', 'GET', '/members?limit=100', { list: true, fields: ['id', 'fullName', 'regNo'] })
await check('fine calculator', 'POST', '/fines/calculate', { body: { loanId: 1 }, fields: ['daysOverdue', 'amount'] })
await check('send email', 'POST', '/notifications/email', {
  status: 202,
  body: { memberId: 1, subject: 'Hi', message: 'Hello' },
})
await check('send sms', 'POST', '/notifications/sms', { status: 202, body: { memberId: 1, message: 'Hello' } })

// AI
await check('ai search', 'GET', '/ai/search?q=python', { list: true, fields: book })
await check('ai recommendations', 'GET', '/ai/recommendations/1', { list: true, fields: book })
await check('ai forecast', 'GET', '/ai/forecast/demand?horizonDays=30', {
  list: true,
  fields: ['bookId', 'forecastPeriod', 'estimatedLoans'],
})
await check('ai categorize', 'POST', '/ai/categorize', { body: { title: 'Clean Code' }, fields: ['suggestions'] })
await check('ai chat', 'POST', '/ai/chat', { body: { message: 'hi' }, fields: ['message', 'conversationId'] })

for (const r of results) {
  console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.ok ? '' : '  -> ' + r.problems.join('; ')}`)
}
console.log(`\n${results.length - failed}/${results.length} passed against ${BASE}`)
process.exit(failed ? 1 : 0)
