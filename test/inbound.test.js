import test from 'node:test'
import assert from 'node:assert/strict'
import { extractCredit } from '../inbound.js'

test('forwarded MIME must pass receiving MX checks, be recent and include a UTR', async () => {
  const at = Date.parse('2026-12-28T11:00:00Z')
  const auth = 'Authentication-Results: mx.cloudflare.net; dkim=pass header.d=famapp.in; dmarc=pass header.from=famapp.in'
  const mail = [auth, 'From: FamApp <no-reply@famapp.in>', 'Date: '+new Date(at).toUTCString(),
    'Subject: You received ₹150.0 in your FamX account', 'Content-Type: text/html; charset=utf-8',
    '', '<p>UTR : <b>123456789012</b> FAM_0123DEAD</p>'].join('\r\n')
  assert.deepEqual(await extractCredit(mail,at), {amount:150,utr:'123456789012',id:'FAM_0123DEAD',at})
  assert.equal(await extractCredit(mail,at+1800001),null)
  for (const bad of [auth.replace('dmarc=pass','dmarc=fail')+'\r\n'+mail,mail.replace('mx.cloudflare.net','other.test'),
    mail.replace('no-reply','other'),mail.replace('UTR','Balance')]) assert.equal(await extractCredit(bad,at),null)
})
