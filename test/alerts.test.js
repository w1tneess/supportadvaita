import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { getPlatformProxy } from 'wrangler'
import { parseAlert, cleanup } from '../alerts.js'
import worker from '../worker.js'

test('credit parsing rejects debits, incomplete references and fractional amounts', () => {
  for (const text of ['Sent ₹150 UTR 123456789012','Received ₹150.10 UTR 123456789012','Received ₹150','Received ₹150 failed UTR 123456789012']) {
    assert.equal(parseAlert(text), null)
  }
})

test('D1 checkout, heartbeat, simultaneous sources, duplicate and ambiguous alerts', async t => {
  const proxy = await getPlatformProxy({persist:false})
  t.after(() => proxy.dispose())
  const db = proxy.env.DB
  await db.exec(fs.readFileSync('schema.sql','utf8').replace(/\s+/g,' ').replaceAll(';',';\n').trim())
  const origin = 'https://example.org'
  const env = { DB: db, GMAIL_KEY: 'mail', FAMAPP_API_KEY: 'secret' }
  async function call(path, body, key) {
    const res = await worker.fetch(new Request(origin+'/api/'+path, {
      method: body ? 'POST' : 'GET', body, headers: { origin, authorization:'Bearer '+key,'content-type':'application/json' }
    }),env)
    return res.json()
  }
  const order = (amount, data={}) => call('famapp', JSON.stringify({ amount, ...data }))
  const email = body => call('alerts/gmail', body, 'mail')
  env.FAMAPP_INBOX = 'test@example.org'
  const push = async (id, amount, utr) => {
    const raw = [
      'Authentication-Results: mx.cloudflare.net; dmarc=pass header.from=famapp.in',
      'From: FamApp <no-reply@famapp.in>',
      'Date: '+new Date(Date.now()+1000).toUTCString(),
      'Subject: You received ₹'+amount+'.0 in your FamX account',
      'Content-Type: text/plain; charset=utf-8', '', 'UTR : '+utr+' '+id
    ].join('\r\n')
    await worker.email({ to:env.FAMAPP_INBOX, rawSize:raw.length, raw }, env)
  }
  assert.equal((await call('famapp')).enabled,false)
  await call('alerts/gmail','heartbeat','phone')
  assert.equal((await call('famapp')).enabled,false)
  await email('heartbeat')
  assert.equal((await call('famapp')).enabled,true)
  const a=await order(150)
  assert.equal((await order(150,a)).status,'PENDING')
  const text='You received ₹150.0 in your FamX account UTR : 123456789012'
  await Promise.all([email(text),push(a.orderId, 150, '123456789012')])
  assert.equal(await db.prepare("SELECT COUNT(*) AS n FROM sources WHERE source='forwarded'").first('n'),1)
  assert.equal(await db.prepare('SELECT COUNT(*) AS n FROM receipts').first('n'),1)
  assert.equal((await order(150,a)).status,'PAID')
  const b=await order(150)
  await push(b.orderId, 150, '123456789012')
  assert.equal((await order(150,b)).status,'PENDING')
  const c=await order(50)
  await order(50)
  assert.equal((await email('Received ₹50 UTR 234567890123')).matched,false)
  await push(c.orderId, 50, '333333333333')
  assert.equal((await order(50,c)).status,'PAID')
  const d=await order(100)
  assert.equal((await email('You received ₹100.0 in your FamX account UTR : 123456789013')).matched,true)
  assert.equal((await order(100,d)).status,'PAID')
  // An already-PAID checkout of the same amount must not block a subsequent unreferenced donation.
  const e=await order(100)
  assert.equal((await email('You received ₹100.0 in your FamX account UTR : 123456789014')).matched,true)
  assert.equal((await order(100,e)).status,'PAID')
  // A newer checkout created after an alert's timestamp must not make the earlier payment ambiguous.
  const f=await order(200)
  const fAt=Date.now()
  await db.prepare('UPDATE checkouts SET created=? WHERE id=?').bind(fAt-2000, f.orderId).run()
  const g=await order(200)
  await db.prepare('UPDATE checkouts SET created=? WHERE id=?').bind(fAt+2000, g.orderId).run()
  const earlyRes = await worker.fetch(new Request(origin+'/api/alerts/gmail', {
    method:'POST',
    body:'You received ₹200.0 in your FamX account UTR : 123456789015',
    headers:{ origin, authorization:'Bearer mail', 'x-received-at':String(fAt) },
  }), env)
  assert.equal((await earlyRes.json()).matched, true)
  assert.equal((await order(200,f)).status,'PAID')
  assert.equal((await order(200,g)).status,'PENDING')
  await db.prepare('UPDATE checkouts SET created=0').run()
  assert.equal((await order(150,b)).status,'EXPIRED')
  await cleanup(db)
  assert.equal(await db.prepare('SELECT COUNT(*) AS n FROM checkouts').first('n'),0)
})
