import { parseAmount } from './src/config/payment.js'

const lifetime = 300000
const json = (value, status = 200) => Response.json(value, { status, headers: { 'Cache-Control': 'no-store' } })

export async function ready(env) {
  if (!env.DB || !env.FAMAPP_API_KEY || !env.GMAIL_KEY) return false
  return Boolean(await env.DB.prepare("SELECT 1 FROM sources WHERE source IN ('gmail','forwarded') AND seen > ? LIMIT 1")
    .bind(Date.now() - 900000).first())
}

export async function checkout(db, amount, id, sign) {
  const now = Date.now()
  if (id) {
    const row = await db.prepare('SELECT created, matched FROM checkouts WHERE id=? AND amount=?').bind(id, amount).first()
    const status = row?.matched ? 'PAID' : row && row.created + lifetime > now ? 'PENDING' : 'EXPIRED'
    return json({ status })
  }
  const orderId = 'FAM_' + crypto.randomUUID().slice(0, 8).toUpperCase()
  await db.prepare('INSERT INTO checkouts(id,amount,created) VALUES (?,?,?)').bind(orderId, amount, now).run()
  return json({ orderId, expiresAt: now + lifetime, token: await sign(orderId, amount) }, 201)
}

export function parseAlert(text) {
  if (typeof text !== 'string' || /failed|declined|requested|debited|refunded|reversed|pending|balance only/i.test(text)) return null
  const credit = text.match(/\b(?:received|credited|sent you|paid you|got)\s*(?:of\s*)?(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)(?![\d.])/i)
  const amount = credit && parseAmount(Number(credit[1].replaceAll(',', '')))
  const utr = text.match(/\b(?:UTR|UPI (?:ref(?:erence)?|transaction)(?: id| no)?)\s*[:#.-]?\s*(\d{12})\b/i)?.[1]
  const id = text.match(/\bFAM_[A-F0-9]{8}\b/i)?.[0].toUpperCase()
  return amount && (utr || id) ? { amount, utr, id } : null
}

export async function receive(request, env, source, sign) {
  const key = env.GMAIL_KEY
  if (!key || request.method !== 'POST' || request.headers.get('authorization') !== 'Bearer ' + key) return json({}, 403)
  if (Number(request.headers.get('content-length')) > 4096) return json({}, 413)
  const text = await request.text()
  const db = env.DB
  const now = Date.now()
  if (text === 'heartbeat') {
    await db.prepare('INSERT OR REPLACE INTO sources(source,seen) VALUES (?,?)').bind(source, now).run()
    return json({ ok: true })
  }
  const alert = parseAlert(text)
  if (!alert) return json({ ignored: true })
  const at = Number(request.headers.get('x-received-at') || now)
  if (!Number.isSafeInteger(at) || at < now-1800000 || at > now+60000 || !alert.utr) return json({ ignored: true })
  const res = await record(db, { ...alert, at }, sign)
  await db.prepare('INSERT OR REPLACE INTO sources(source,seen) VALUES (?,?)').bind(source, now).run()
  return res
}

export async function record(db, alert, sign) {
  const now = Date.now()
  const { id, amount, utr, at } = alert
  const fingerprint = await sign('receipt:' + (utr || id), 0)
  // A single D1 batch serializes matching and recording, even if both sources arrive together.
  // A delayed alert must never match a newer checkout. When no reference is present, only
  // count unmatched checkouts created at or before the email timestamp so an already-PAID
  // donation or a later checkout cannot block this match.
  const results = await db.batch([
    db.prepare(`UPDATE checkouts SET matched=? WHERE amount=? AND matched IS NULL AND created>? AND created<=?
      AND ((? IS NOT NULL AND id=?) OR (? IS NULL AND
        (SELECT count(*) FROM checkouts WHERE amount=? AND matched IS NULL AND created>? AND created<=?)=1))
      AND NOT EXISTS (SELECT 1 FROM receipts WHERE fingerprint=?)`)
      .bind(now, amount, at-lifetime, at, id ?? null, id ?? null, id ?? null, amount, at-2*lifetime, at, fingerprint),
    db.prepare('INSERT OR IGNORE INTO receipts(fingerprint,seen) VALUES (?,?)').bind(fingerprint, now),
  ])
  return json({ matched: results[0].meta.changes === 1 })
}

export async function cleanup(db) {
  const cutoff = Date.now() - 86400000
  await db.batch(['DELETE FROM checkouts WHERE created<?', 'DELETE FROM receipts WHERE seen<?']
    .map(sql => db.prepare(sql).bind(cutoff)))
}
