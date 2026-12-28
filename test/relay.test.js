import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import fs from 'node:fs'

test('Gmail relay filters sender authentication and only forwards payment fields', () => {
  const calls = []
  const message = {
    internalDate: Date.now(), snippet: 'Private name Balance ₹500 UTR : 123456789012',
    payload: { headers: [
      { name: 'From', value: 'FamApp <no-reply@famapp.in>' },
      { name: 'Subject', value: 'You received ₹150.0 in your FamX account' },
      { name: 'Authentication-Results', value: 'mx.google.com; dmarc=pass (p=reject) header.from=famapp.in' },
    ] },
  }
  let lastQuery = null
  const ctx = {
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => k === 'GMAIL_KEY' ? 'key' : '1' }) },
    CacheService: { getScriptCache: () => ({ get() {}, put() {} }) },
    Gmail: { Users: { Messages: { list: (_, opts) => { lastQuery = opts; return {messages:[{id:'demo'}]} }, get: () => message } } },
    UrlFetchApp: { fetch: (_, opts) => {
      calls.push(opts.payload)
      return { getResponseCode: () => 200, getContentText: () => '{}' }
    } },
  }
  vm.runInNewContext(fs.readFileSync('setup/Code.gs', 'utf8'), ctx)
  ctx.pollFamApp()
  assert.equal(lastQuery.includeSpamTrash, true)
  assert.match(lastQuery.q, /in:anywhere -in:trash/)
  message.payload.headers[2].value = 'mx.google.com; dmarc=fail header.from=famapp.in'
  ctx.pollFamApp()
  assert.deepEqual(calls, ['Received INR 150.0 UTR 123456789012','heartbeat','heartbeat'])
})
