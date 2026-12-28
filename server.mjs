// server.mjs — স্থিরচিত্র পাঠক ও বিকাশ পেমেন্ট সার্ভার
// আনন্দকানন (sushen/Ananda-Kanan) reader-server.mjs + payment/chapter-test.mjs থেকে আনা।
// কোনো npm প্যাকেজ লাগে না (Node 20.12+)।
//
// স্থানীয় (নিজের কম্পিউটার): সব ১৭৩টি কবিতা খোলা থাকে — লেখকের প্রিভিউ।
//   PAYWALL=1 দিলে স্থানীয়ভাবেও পেমেন্ট-দেয়াল চালু করে পরীক্ষা করা যায়।
// Render (RENDER=true): পেমেন্ট-দেয়াল চালু। প্রথম FREE_PREVIEW_POEMS টি কবিতা বিনামূল্যে,
//   বাকি কবিতা খণ্ড ধরে বিকাশে পেমেন্ট ও TrxID যাচাইয়ের পর খোলে।
import {createServer} from 'node:http'
import {readFile, writeFile, mkdir} from 'node:fs/promises'
import {readFileSync, existsSync, statSync} from 'node:fs'
import {randomBytes, timingSafeEqual} from 'node:crypto'
import {execFile} from 'node:child_process'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const env = (k, d = '') => (process.env[k] ?? '').trim() || d

// .env (ঐচ্ছিক, শুধু স্থানীয়) — আগে থেকে সেট করা env জেতে।
try {
  for (const line of readFileSync(path.join(ROOT, '.env'), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
} catch {}

const port = Number(process.env.PORT) || 8000
const hosted = process.env.RENDER === 'true'
const host = env('HOST') || (hosted || process.env.PORT ? '0.0.0.0' : '127.0.0.1')
const paywall = hosted || env('PAYWALL') === '1'
const FREE = Math.max(0, Math.floor(Number(env('FREE_PREVIEW_POEMS', '5'))) || 0)
const PRICE_BDT = Math.max(1, Math.floor(Number(env('PRICE_BDT', '150'))) || 150)
const PRICE = PRICE_BDT * 100 // পয়সা
const BKASH_NUMBER = env('BKASH_NUMBER', '01725588360')
const DATA_DIR = env('DATA_DIR') || path.join(ROOT, 'data')
const ADMIN_SECRET = env('ADMIN_SECRET')
const ticketFile = path.join(ROOT, '.author', 'reader-payment.json')

// ---------- বইয়ের তথ্য ----------
function loadPoems() {
  const src = readFileSync(path.join(ROOT, 'poems-data.js'), 'utf8')
  return JSON.parse(src.slice(src.indexOf('['), src.lastIndexOf(']') + 1))
}
const poemVolume = pm => (Number.isInteger(pm.volume) && pm.volume >= 1 && pm.volume <= 4 ? pm.volume : 1)
const isFree = pm => pm.n <= FREE
const VOLUMES = [
  { v: 1, no: 'প্রথম খণ্ড', name: 'স্থিরচিত্র' },
  { v: 2, no: 'দ্বিতীয় খণ্ড', name: 'কাঠগোলাপ' },
  { v: 3, no: 'তৃতীয় খণ্ড', name: 'আফ্রোদিতি' },
  { v: 4, no: 'চতুর্থ খণ্ড', name: 'মোসাদ্দেকের রানী' },
]
const BN = '০১২৩৪৫৬৭৮৯'
const bn = n => String(n).replace(/\d/g, d => BN[+d])
const volumeLabel = v => { const x = VOLUMES[v - 1]; return x ? x.no + ' · ' + x.name : 'খণ্ড ' + bn(v) }

// ---------- পেমেন্ট যাচাই: Google Apps Script (আনন্দকাননের মতো) ----------
// স্থিরচিত্রের নিজস্ব Apps Script ঠিকানা দিতে হবে; আনন্দকাননের Sheet-এ যেন কিছু না যায়।
const appsScriptUrl = () => env('APPS_SCRIPT_URL')
const envTicket = () => env('READER_PAYMENT_TICKET')
function hasTicket() { return Boolean(envTicket()) || existsSync(ticketFile) }
function readTicket() { return envTicket() || JSON.parse(readFileSync(ticketFile, 'utf8')).ticket }
function backend() {
  const b = env('PAYMENT_BACKEND').toLowerCase()
  if (b === 'local' || b === 'apps-script') return b
  return hosted ? 'apps-script' : 'local'
}
async function verifyRemote(ticket, browser, id, request) {
  const endpoint = appsScriptUrl()
  if (!endpoint) throw Error('no endpoint')
  const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'volume', browser, ticket, id, ...request }), signal: AbortSignal.timeout(25000) })
  if (!r.ok) throw Error('Verifier unavailable')
  return r.json()
}

// ---------- স্থানীয় খাতা (data/payments.json): Preview.gs-এর volumeRequest_ ও creditPayment_-এর একই নিয়ম ----------
// সারি: {order, id, status, submitted, matched, browser, volume, name, phone, place, received, spent, balanceAfter, verified}
const ledgerFile = path.join(DATA_DIR, 'payments.json')
let ledger = null
function loadLedger() {
  if (ledger) return ledger
  try { ledger = JSON.parse(readFileSync(ledgerFile, 'utf8')) } catch { ledger = { rows: [] } }
  if (!Array.isArray(ledger.rows)) ledger.rows = []
  return ledger
}
let saving = Promise.resolve()
function saveLedger() {
  const text = JSON.stringify(ledger, null, 1)
  saving = saving.then(async () => { await mkdir(DATA_DIR, { recursive: true }); await writeFile(ledgerFile + '.tmp', text); const { rename } = await import('node:fs/promises'); await rename(ledgerFile + '.tmp', ledgerFile) })
  return saving
}
function phoneKey(v) {
  let s = String(v ?? '').replace(/[০-৯]/g, c => String(c.charCodeAt(0) - 2534)).replace(/['\s-]/g, '')
  s = s.replace(/^\+?88/, '')
  if (/^1[3-9][0-9]{8}$/.test(s)) s = '0' + s
  return s
}
const tk = v => { const n = Number(String(v ?? '').replace(/[^0-9.-]/g, '')); return Number.isFinite(n) ? n : 0 }
function balanceFor(rows, browser, phone) {
  const key = phoneKey(phone)
  let t = 0
  for (const x of rows) {
    if (!x.order || x.browser !== browser) continue
    if (key && x.phone && phoneKey(x.phone) !== key) continue
    t += tk(x.received) - tk(x.spent)
  }
  return Math.round(t * 100)
}
function phoneOf(rows, index, browser) {
  if (index >= 0 && rows[index].phone) return rows[index].phone
  const own = rows.find(x => x.order && x.browser === browser && x.phone)
  return own ? own.phone : ''
}
function accountState(browser, volume) {
  const rows = loadLedger().rows
  const index = rows.findIndex(x => x.order && x.browser === browser && x.volume === volume)
  const balance = balanceFor(rows, browser, phoneOf(rows, index, browser))
  return { rows, index, balance, due: Math.max(0, PRICE - balance) }
}
function stateOf(browser, volume, extra = {}) {
  const s = accountState(browser, volume)
  return { volume, ...extra, balance: s.balance, due: s.index >= 0 && s.rows[s.index].status === 'Matched' ? 0 : s.due }
}
function linkReturningReader(rows, dupIndex, index, r) {
  const existing = rows[dupIndex]
  const row = index >= 0 ? rows[index] : null
  if (!row || row.status !== 'Registered') return null
  const phone = phoneKey(row.phone)
  if (!phone) return null
  const holds = x => x.id === r.id || String(x.verified || '').trim() === r.id
  const owner = rows.find(x => x.order && holds(x) && x.status === 'Matched' && phoneKey(x.phone) === phone) ||
    (holds(existing) && String(existing.verified || '').trim() !== '' && phoneKey(existing.phone) === phone &&
      rows.some(x => x.order && x.browser === existing.browser && x.status === 'Matched' && phoneKey(x.phone) === phone) ? existing : null)
  if (!owner) return null
  const oldBrowser = owner.browser
  if (!oldBrowser || oldBrowser === r.browser) return null
  rows.forEach((x, i) => {
    if (!x.order || x.browser !== oldBrowser || i === index) return
    if (x.phone && phoneKey(x.phone) !== phone) return
    x.browser = r.browser
  })
  const moved = rows.some((x, i) => x.order && i !== index && x.browser === r.browser && x.volume === r.volume && x.status === 'Matched')
  if (moved) {
    if (!row.id) rows.splice(index, 1)
    const s = accountState(r.browser, r.volume)
    return { volume: r.volume, matched: true, linked: true, balance: s.balance, due: 0 }
  }
  const s = accountState(r.browser, r.volume)
  return { volume: r.volume, registered: true, linked: true, balance: s.balance, due: s.due }
}
async function localVolumeRequest(r) {
  if (!/^[a-f0-9]{48}$/.test(r.browser) || !Number.isInteger(r.volume) || r.volume < 1 || r.volume > 4) throw Error('Invalid request')
  const rows = loadLedger().rows
  let index = rows.findIndex(row => row.order && row.browser === r.browser && row.volume === r.volume)
  let row = rows[index]
  if (row && row.status === 'Matched') return stateOf(r.browser, r.volume, { matched: true })
  if (row && row.status === 'Pending') return stateOf(r.browser, r.volume, { pending: true })
  if (r.profile) {
    const { name, phone, place } = r.profile
    if (typeof name !== 'string' || !name.trim() || name.length > 80 || /^[=+@-]/.test(name.trim()) ||
      typeof phone !== 'string' || !/^01[3-9][0-9]{8}$/.test(phone) ||
      typeof place !== 'string' || !place.trim() || place.length > 100 || /^[=+@-]/.test(place.trim())) throw Error('Invalid profile')
    if (!row) {
      row = { order: 'STHIR-' + randomBytes(8).toString('hex'), id: '', status: 'Registered', submitted: new Date().toISOString(), matched: '', browser: r.browser,
        volume: r.volume, name: '', phone: '', place: '', received: '', spent: '', balanceAfter: '', verified: '' }
      rows.push(row)
    }
    Object.assign(row, { volume: r.volume, name: name.trim(), phone, place: place.trim() })
    await saveLedger()
    return stateOf(r.browser, r.volume, { registered: true })
  }
  if (r.spend === true) {
    if (!row || row.status !== 'Registered') return stateOf(r.browser, r.volume, { registered: false })
    const s = accountState(r.browser, r.volume)
    if (s.balance < PRICE) return stateOf(r.browser, r.volume, { registered: true })
    row.status = 'Matched'; row.matched = new Date().toISOString()
    row.spent = tk(row.spent) + PRICE / 100
    row.balanceAfter = (s.balance - PRICE) / 100
    await saveLedger()
    return stateOf(r.browser, r.volume, { matched: true })
  }
  if (r.id) {
    if (typeof r.id !== 'string' || !/^[A-Z0-9]{5,32}$/.test(r.id)) throw Error('Check receipt')
    const dupIndex = rows.findIndex(x => x.order && (x.id === r.id || String(x.verified || '').trim() === r.id))
    if (dupIndex >= 0) {
      const linked = linkReturningReader(rows, dupIndex, index, r)
      if (linked) { await saveLedger(); return linked }
      return { volume: r.volume, duplicate: true }
    }
    if (!row || row.status !== 'Registered') throw Error('Check receipt')
    row.id = r.id; row.status = 'Pending'; row.submittedAt = new Date().toISOString()
    await saveLedger()
    return stateOf(r.browser, r.volume, { pending: true })
  }
  return stateOf(r.browser, r.volume, { registered: !!row })
}
// লেখক নিজে যাচাই করে অনুমোদন দিলে (বা ফোন অ্যাপ মেলালে): প্রাপ্ত টাকা জমা, ব্যালেন্স ≥ মূল্য হলে খণ্ড খোলে।
async function localCredit(order, paidPoisha, phone) {
  const rows = loadLedger().rows
  const i = rows.findIndex(x => x.order === order)
  if (i < 0) return { error: 'not found' }
  const row = rows[i]
  if (row.status !== 'Pending') return { error: 'not pending' }
  if (phone && row.phone && phoneKey(phone) !== phoneKey(row.phone)) return { error: 'phone mismatch' }
  const id = row.id
  if (rows.some((x, j) => j !== i && String(x.verified || '').trim() === id)) return { error: 'duplicate' }
  const known = Number.isSafeInteger(paidPoisha) && paidPoisha >= 0
  const paid = known ? paidPoisha : PRICE
  row.received = tk(row.received) + paid / 100
  row.verified = id
  const balance = balanceFor(rows, row.browser, row.phone)
  if (!known || balance >= PRICE) {
    row.status = 'Matched'; row.matched = new Date().toISOString()
    row.spent = tk(row.spent) + PRICE / 100
  } else row.status = 'Registered'
  row.balanceAfter = balanceFor(rows, row.browser, row.phone) / 100
  await saveLedger()
  return { ok: true, status: row.status }
}

async function verify(browser, id, request) {
  if (backend() === 'local') return localVolumeRequest({ browser, id, ...request })
  if (!hasTicket()) return { closed: true }
  return verifyRemote(readTicket(), browser, id, request)
}

// ---------- অ্যাক্সেস ----------
async function unlockedVolumes(browser) {
  const open = []
  if (!browser) return open
  for (let v = 1; v <= 4; v++) {
    try { const d = await verify(browser, '', { volume: v }); if (d && d.matched === true) open.push(v) } catch {}
  }
  return open
}
function canRead(pm, open) { return !paywall || isFree(pm) || open.includes(poemVolume(pm)) }
function publicPoem(pm, open) {
  if (canRead(pm, open)) return pm
  return { ...pm, lines: [], painting: null, locked: true }
}
function poemsFor(open) {
  const all = loadPoems()
  return '// poems-data.js — সার্ভার থেকে; বন্ধ কবিতার লেখা এখানে পাঠানো হয় না।\nwindow.STHIRCHITRO_POEMS = ' +
    JSON.stringify(all.map(pm => publicPoem(pm, open)), null, 1) + ';\n'
}

// ---------- HTTP ----------
const COOKIE = 'sthirchitroReader'
const cookieOf = req => req.headers.cookie?.match(/(?:^|; )sthirchitroReader=([a-f0-9]{48})/)?.[1]
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.otf': 'font/otf', '.ttf': 'font/ttf', '.woff': 'font/woff', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.png': 'image/png', '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml' }
function safeEqual(a, b) { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y) }
async function readBody(req, limit = 4096) {
  let body = ''
  for await (const chunk of req) { body += chunk; if (body.length > limit) throw Error('too large') }
  return body
}
function json(res, data, code = 200) { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(data)) }
async function sendFile(res, rel, method) {
  const file = path.join(ROOT, rel)
  if (!file.startsWith(ROOT + path.sep) || !existsSync(file) || !statSync(file).isFile()) return res.writeHead(404).end()
  const data = await readFile(file)
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' })
  res.end(method === 'HEAD' ? undefined : data)
}
function originOk(req) {
  const h = req.headers.host || ''
  const ok = hosted ? [h] : [h, 'localhost:' + port, '127.0.0.1:' + port]
  return ['https://' + h, ...ok.map(x => 'http://' + x)].includes(req.headers.origin)
}
function hostOk(req) {
  const h = req.headers.host || ''
  if (hosted) return h !== ''
  return [ 'localhost:' + port, '127.0.0.1:' + port, '[::1]:' + port ].includes(h) || (env('HOST') !== '' && h.endsWith(':' + port))
}

async function paymentPost(req, res, urlPath) {
  const cookie = cookieOf(req)
  if (!cookie || !originOk(req)) return json(res, { error: 'পরীক্ষার মেয়াদ শেষ। আবার সংযোগ করুন।' })
  let body
  try { body = JSON.parse(await readBody(req, 1024)) } catch { return res.writeHead(400).end() }
  const volume = body?.volume
  if (!Number.isInteger(volume) || volume < 1 || volume > 4) return res.writeHead(400).end()
  const { id, profile, spend } = body
  const resume = urlPath === '/resume'
  if (!resume && !profile && spend !== true && (typeof id !== 'string' || !/^[A-Z0-9]{5,32}$/.test(id))) return json(res, { error: 'সঠিক TrxID লিখুন।' })
  if (backend() === 'apps-script' && !hasTicket()) return json(res, { error: 'পেমেন্ট যাচাই এখন বন্ধ আছে। টাকা পাঠাবেন না।' })
  try {
    const data = await verify(cookie, resume || profile || spend ? '' : id, { volume, profile: resume ? undefined : profile, spend: !resume && spend === true })
    if (data.closed) return json(res, { error: 'পেমেন্ট যাচাই এখন বন্ধ আছে। টাকা পাঠাবেন না।' })
    if (data.error) return json(res, { error: 'তথ্য যাচাই করা যায়নি। আবার টাকা পাঠাবেন না।' })
    if (data.volume !== volume) return json(res, { error: 'তথ্য যাচাই করা যায়নি। আবার টাকা পাঠাবেন না।' })
    if (data.duplicate) return json(res, { error: 'এই TrxID আগে জমা হয়েছে। লেখকের সঙ্গে যোগাযোগ করুন। আবার টাকা পাঠাবেন না।' })
    if (data.matched === true) {
      const poems = loadPoems().filter(pm => poemVolume(pm) === volume)
      return json(res, { poems, unlocked: await unlockedVolumes(cookie), balance: data.balance, ...(data.linked === true ? { linked: true } : {}) })
    }
    json(res, { pending: data.pending === true, registered: data.registered === true, balance: data.balance, due: data.due, ...(data.linked === true ? { linked: true } : {}) })
  } catch { json(res, { error: 'সংযোগ পাওয়া যায়নি। আবার চেষ্টা করুন।' }) }
}

// ---------- লেখকের অনুমোদন পাতা (শুধু স্থানীয় খাতার জন্য; ADMIN_SECRET দিয়ে সুরক্ষিত) ----------
function adminAuth(req) {
  if (!ADMIN_SECRET) return false
  const h = req.headers.authorization || ''
  if (!h.startsWith('Basic ')) return false
  const [user, ...rest] = Buffer.from(h.slice(6), 'base64').toString('utf8').split(':')
  return user === 'admin' && safeEqual(rest.join(':'), ADMIN_SECRET)
}
const escHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
function adminPage(note = '') {
  const rows = loadLedger().rows.filter(r => r.order)
  const line = r => '<tr><td>' + escHtml(volumeLabel(r.volume)) + '</td><td>' + escHtml(r.name) + '</td><td dir="ltr">' + escHtml(r.phone) + '</td><td>' + escHtml(r.place) +
    '</td><td dir="ltr">' + escHtml(r.id) + '</td><td>' + escHtml(r.status === 'Pending' ? 'অপেক্ষমাণ' : r.status === 'Matched' ? 'খোলা হয়েছে' : 'নিবন্ধিত') + '</td><td>' +
    escHtml(bn(tk(r.received))) + '</td><td>' + (r.status === 'Pending'
      ? '<form method="post" action="/admin/approve"><input type="hidden" name="order" value="' + escHtml(r.order) + '"><input name="paid" inputmode="decimal" placeholder="প্রাপ্ত টাকা" size="8"> <button>অনুমোদন</button></form>' +
        '<form method="post" action="/admin/reject"><input type="hidden" name="order" value="' + escHtml(r.order) + '"><button>বাতিল</button></form>'
      : '') + '</td></tr>'
  return '<!doctype html><html lang="bn"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>স্থিরচিত্র · পেমেন্ট অনুমোদন</title>' +
    '<style>body{background:#f7f5ec;color:#153d34;font:17px/1.6 "Nirmala UI",sans-serif;margin:24px auto;max-width:1100px;padding:0 16px}h1{font-weight:500}table{border-collapse:collapse;width:100%;background:#fffdf8}' +
    'td,th{border:1px solid #dcd8c9;padding:6px 8px;text-align:left}button{font:inherit;padding:4px 12px;border-radius:6px;border:1px solid #1b4a42;background:#112f2c;color:#fff6dd}form{display:inline}</style>' +
    '<h1>স্থিরচিত্র · পেমেন্ট অনুমোদন</h1><p>প্রতি খণ্ড ৳' + bn(PRICE_BDT) + ' · বিকাশ ' + escHtml(BKASH_NUMBER) + '</p>' +
    (backend() !== 'local' ? '<p>পেমেন্ট যাচাই Google Sheet দিয়ে হচ্ছে; অনুমোদন সেখানেই করুন।</p>' : '') +
    (note ? '<p><b>' + escHtml(note) + '</b></p>' : '') +
    '<p>নিজের বিকাশ হিসাবে TrxID, টাকার পরিমাণ ও প্রেরকের নম্বর মিলিয়ে দেখে তবেই অনুমোদন দিন।</p>' +
    '<table><tr><th>খণ্ড</th><th>নাম</th><th>মোবাইল</th><th>এলাকা</th><th>TrxID</th><th>অবস্থা</th><th>জমা (৳)</th><th></th></tr>' +
    (rows.length ? rows.slice().reverse().map(line).join('') : '<tr><td colspan="8">এখনও কোনো পাঠক নেই</td></tr>') + '</table></html>'
}
async function adminRoute(req, res, urlPath) {
  if (!ADMIN_SECRET) return res.writeHead(404).end()
  if (!adminAuth(req)) { res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="sthirchitro-admin", charset="UTF-8"' }); return res.end() }
  if (req.method === 'GET' && urlPath === '/admin') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(adminPage())
  }
  if (req.method === 'POST' && ['/admin/approve', '/admin/reject'].includes(urlPath)) {
    if (req.headers.origin && !originOk(req)) return res.writeHead(403).end()
    const form = new URLSearchParams(await readBody(req))
    const order = form.get('order') || ''
    let note = ''
    if (backend() !== 'local') note = 'স্থানীয় খাতা চালু নেই।'
    else if (urlPath === '/admin/approve') {
      const raw = (form.get('paid') || '').replace(/[০-৯]/g, d => String(d.charCodeAt(0) - 2534)).trim()
      const paid = raw ? Math.round(Number(raw) * 100) : undefined
      const r = await localCredit(order, Number.isFinite(paid) ? paid : undefined, '')
      note = r.ok ? (r.status === 'Matched' ? 'অনুমোদিত — খণ্ডটি খুলে গেছে।' : 'আংশিক জমা — পাঠক আরেকটি TrxID দিতে পারবেন।') : 'অনুমোদন হয়নি: ' + r.error
    } else {
      const row = loadLedger().rows.find(x => x.order === order)
      if (row && row.status === 'Pending') { row.status = 'Registered'; row.rejected = row.id; row.id = ''; await saveLedger(); note = 'বাতিল করা হয়েছে।' }
      else note = 'বাতিল হয়নি।'
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(adminPage(note))
  }
  res.writeHead(404).end()
}

const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  try {
    if (!hostOk(req)) return res.writeHead(403).end()
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0])
    const query = new URLSearchParams((req.url || '').split('?')[1] || '')
    if (urlPath === '/admin' || urlPath.startsWith('/admin/')) return await adminRoute(req, res, urlPath)
    if (urlPath === '/check' || urlPath === '/resume') {
      if (req.method !== 'POST') return res.writeHead(405, { Allow: 'POST' }).end()
      return await paymentPost(req, res, urlPath)
    }
    if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405, { Allow: 'GET, HEAD' }).end()

    if (urlPath === '/' || urlPath === '/index.html') {
      let sid = cookieOf(req)
      const headers = { 'Content-Type': 'text/html; charset=utf-8', 'X-Frame-Options': 'DENY' }
      if (!sid) { sid = randomBytes(24).toString('hex'); headers['Set-Cookie'] = COOKIE + '=' + sid + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=34560000' + (hosted ? '; Secure' : '') }
      let html = await readFile(path.join(ROOT, 'index.html'), 'utf8')
      const localPaywall = !hosted && query.get('paywall') === '1'
      const active = paywall || localPaywall
      const cfg = { paywall: active, freePreview: FREE, price: PRICE_BDT, bkash: BKASH_NUMBER, volumes: VOLUMES }
      html = html.replace('<!--PAY-->', '<script>window.STHIRCHITRO_PAY=' + JSON.stringify(cfg).replace(/</g, '\\u003c') + '<\/script>')
      res.writeHead(200, headers)
      return res.end(req.method === 'HEAD' ? undefined : html)
    }
    if (urlPath === '/poems-data.js') {
      const open = paywall ? await unlockedVolumes(cookieOf(req)) : [1, 2, 3, 4]
      const body = poemsFor(open)
      res.writeHead(200, { 'Content-Type': MIME['.js'] })
      return res.end(req.method === 'HEAD' ? undefined : body)
    }
    if (urlPath === '/api/poems') {
      const open = paywall ? await unlockedVolumes(cookieOf(req)) : [1, 2, 3, 4]
      return json(res, { paywall, freePreview: FREE, unlocked: open, poems: loadPoems().filter(pm => canRead(pm, open)) })
    }
    if (urlPath === '/paintings/cover.png') return sendFile(res, 'paintings/cover.png', req.method)
    if (urlPath === '/payment/bkash-qr.jpg') return sendFile(res, 'payment/bkash-qr.jpg', req.method)
    let m = urlPath.match(/^\/fonts\/([A-Za-z0-9._-]+\.(?:otf|ttf|woff2?))$/)
    if (m) return sendFile(res, 'fonts/' + m[1], req.method)
    m = urlPath.match(/^\/paintings\/(\d{3})\.(jpg|jpeg|png|webp)$/i)
    if (m) {
      if (paywall) {
        const pm = loadPoems().find(p => p.id === m[1])
        const open = await unlockedVolumes(cookieOf(req))
        if (!pm || !canRead(pm, open)) return res.writeHead(404).end()
      }
      return sendFile(res, 'paintings/' + m[1] + '.' + m[2], req.method)
    }
    // poems/*.md, src/, server files, data/ কখনো পরিবেশন করা হয় না।
    res.writeHead(404).end()
  } catch { if (!res.headersSent) res.writeHead(500); res.end() }
})

const shown = 'http://localhost:' + port + '/'
server.once('error', err => {
  if (err.code === 'EADDRINUSE') { console.error('Port ' + port + ' is already in use. Close the other server or set PORT.'); process.exit(1) }
  throw err
}).listen(port, host, () => {
  console.log(hosted ? 'Listening on ' + host + ':' + port : 'Sthirchitro reader: ' + shown + (paywall ? ' (paywall on)' : ' (local preview: all poems open)'))
  if (process.argv.includes('--open') && process.platform === 'win32') execFile('explorer.exe', [shown])
})
