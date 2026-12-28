import PostalMime from 'postal-mime'
import { parseAlert, record } from './alerts.js'

// Only the topmost result from the receiving MX is authoritative. Accept a
// narrow, unquoted DMARC result and reject ambiguous headers.
export async function extractCredit(raw, now = Date.now()) {
  const mail = await PostalMime.parse(raw, { maxNestingDepth: 10, maxPartCount: 40, maxHeadersSize: 65536 })
  const values = key => mail.headers.filter(h => h.key === key).map(h => h.value)
  if (['from','subject','date'].some(key => values(key).length !== 1)) return null
  const auth = values('authentication-results')[0] || ''
  if (!/^mx\.cloudflare\.net\s*;/i.test(auth) ||
      !/;\s*dmarc=pass\b(?:\s+\([^;()]*\))*\s+header\.from=famapp\.in(?:\s|;|$)/i.test(auth)) return null
  if (mail.from?.address?.toLowerCase() !== 'no-reply@famapp.in') return null
  const subject = mail.subject?.match(/^You received ₹([\d,]+(?:\.0{1,2})?) in your FamX account\s*$/i)
  const at = Date.parse(mail.date)
  if (!subject || !Number.isFinite(at) || at < now-1800000 || at > now+60000) return null
  const body = (mail.text || mail.html?.replace(/<[^>]*>/g, ' ') || '').replace(/&nbsp;/gi, ' ')
  const utr = body.match(/\bUTR\s*:?\s*(\d{12})\b/i)
  const ref = body.match(/\bFAM_[A-F0-9]{8}\b/i)
  if (!utr) return null
  const alert = parseAlert('Received INR ' + subject[1] + ' UTR ' + utr[1] + (ref ? ' ' + ref[0] : ''))
  return alert && { ...alert, at }
}

export async function inbound(message, env, sign) {
  if (message.to !== env.FAMAPP_INBOX || message.rawSize > 512000) return
  const alert = await extractCredit(message.raw)
  if (!alert) return
  await record(env.DB, alert, sign)
  await env.DB.prepare("INSERT OR REPLACE INTO sources(source,seen) VALUES ('forwarded',?)").bind(Date.now()).run()
}
