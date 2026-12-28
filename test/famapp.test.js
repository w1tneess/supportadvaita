import { test } from 'node:test'
import assert from 'node:assert/strict'
import { handleFamapp } from '../worker.js'

const env = { FAMAPP_URL: 'https://gateway.example', FAMAPP_API_KEY: 'test-only' }
const origin = 'https://support.example'
const request = (body, from = origin) => new Request(origin + '/api/famapp', body ? {
  method: 'POST', headers: { origin: from, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
} : {})
const orderId = 'FAM_1234ABCD'
const order = {
  amount: 150, orderId, status: 'PENDING', expiresAt: new Date(Date.now() + 300000).toISOString(),
  upiLink: 'upi://pay?pa=advaita%40fam&am=150.00&tn=' + orderId + '&cu=INR',
}
const create = (changes = {}) => handleFamapp(request({ amount: 150, note: 'private' }), env,
  async () => Response.json({ ok: true, order: { ...order, ...changes } }))

test('disabled without HTTPS and a key', async () => {
  for (const config of [{}, { ...env, FAMAPP_URL: 'http://gateway.example' }]) {
    assert.deepEqual(await (await handleFamapp(request(), config)).json(), { enabled: false })
    assert.equal((await handleFamapp(request({ amount: 150 }), config)).status, 503)
  }
})

test('reject invalid amounts, cross-origin calls and unauthorized lookups', async () => {
  for (const req of [request({ amount: 0 }), request({ amount: 5.01 }), request({ amount: 1 }, 'https://other.example'),
    request({ amount: 1, orderId }), request({ amount: 1, orderId: '../transactions' })]) {
    assert.equal((await handleFamapp(req, env)).status, 400)
  }
})

test('only exact amount and fixed payee are accepted', async () => {
  for (const change of [{ amount: 151 }, { upiLink: order.upiLink.replace('advaita', 'other') }, { expiresAt: 'invalid' }]) {
    assert.equal((await create(change)).status, 503)
  }
})

test('only forwards amount and returns scoped status without transaction details', async () => {
  const response = await handleFamapp(request({ amount: 150, note: 'private' }), env, async (url, options) => {
    assert.equal(url.pathname, '/api/orders')
    assert.equal(options.headers['x-api-key'], env.FAMAPP_API_KEY)
    assert.deepEqual(JSON.parse(options.body), { amount: 150, uniquePaise: false })
    return Response.json({ ok: true, order })
  })
  assert.equal(response.status, 201)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  const { token } = await response.json()
  assert.equal((await handleFamapp(request({ amount: 1, orderId, token }), env)).status, 400)
  for (const status of ['PENDING', 'PAID', 'CANCELLED', 'EXPIRED']) {
    const result = await handleFamapp(request({ amount: 150, orderId, token }), env, async url => {
      assert.equal(url.pathname, '/api/orders/' + orderId)
      return Response.json({ ok: true, orderId, amount: 150, status, paid: status === 'PAID', transactionId: 'private' })
    })
    assert.deepEqual(await result.json(), { status })
  }
})
