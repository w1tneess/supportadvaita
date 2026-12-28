import { inbound } from './inbound.js'
import { checkout, ready, receive, cleanup } from './alerts.js'
import { parseAmount, PAYMENT_CONFIG } from './src/config/payment.js'

const reply = (body, status = 200) => Response.json(body, {
  status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
})
const invalid = () => reply({ error: 'Invalid request' }, 400)
const unavailable = () => reply({ error: 'Status unavailable' }, 503)
const reference = /^FAM_[A-F0-9]{8}$/

// Bind status checks to this checkout without exposing the gateway key.
async function ticket(key, id, amount) {
  const bytes = new TextEncoder()
  const secret = await crypto.subtle.importKey('raw', bytes.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const mac = await crypto.subtle.sign('HMAC', secret, bytes.encode(`support:${id}:${amount}`))
  return btoa(String.fromCharCode(...new Uint8Array(mac)))
}

export async function handleFamapp(request, env, send = fetch) {
  const url = new URL(request.url)
  const key = env.FAMAPP_API_KEY
  const host = env.FAMAPP_URL
  const enabled = env.DB ? await ready(env) : Boolean(key && host && /^https:\/\/[^/?#@]+\/?$/.test(host))
  if (request.method === 'GET') return reply({ enabled })
  if (!enabled) return unavailable()
  if (request.method !== 'POST' || request.headers.get('origin') !== url.origin ||
      request.headers.get('content-type') !== 'application/json' ||
      Number(request.headers.get('content-length')) > 512) return invalid()

  const payload = await request.json().catch(() => null)
  const amount = parseAmount(payload?.amount)
  if (!amount) return invalid()
  const { orderId, token } = payload
  const checking = orderId !== undefined
  if (checking && (typeof orderId !== 'string' || !reference.test(orderId) ||
      token !== await ticket(key, orderId, amount))) return invalid()

  try {
    if (!checking && env.CREATE_LIMIT && !(await env.CREATE_LIMIT.limit({ key: request.headers.get('cf-connecting-ip') || 'local' })).success) return reply({}, 429)
    if (env.DB) return await checkout(env.DB, amount, orderId, (id, value) => ticket(key, id, value))
    const path = checking ? '/api/orders/' + orderId : '/api/orders'
    const response = await send(new URL(path, host), {
      method: checking ? 'GET' : 'POST',
      headers: { 'x-api-key': key, 'Content-Type': 'application/json' },
      body: checking ? undefined : JSON.stringify({ amount, uniquePaise: false }),
      redirect: 'error', signal: AbortSignal.timeout(6500),
    })
    if (!response.ok) return unavailable()
    const data = await response.json()
    const order = checking ? data : data.order
    if (!data.ok || order?.amount !== amount) return unavailable()
    if (checking) {
      if (order.orderId !== orderId || !['PENDING', 'PAID', 'EXPIRED', 'CANCELLED'].includes(order.status) ||
          order.paid !== (order.status === 'PAID')) return unavailable()
      return reply({ status: order.status })
    }
    const id = order.orderId
    const expiresAt = Date.parse(order.expiresAt)
    const link = new URL(order.upiLink)
    if (!reference.test(id) || order.status !== 'PENDING' || !(expiresAt > Date.now()) ||
        link.searchParams.get('pa') !== PAYMENT_CONFIG.upiId || link.searchParams.get('tn') !== id ||
        link.searchParams.get('cu') !== 'INR' || Number(link.searchParams.get('am')) !== amount) return unavailable()
    // The browser builds its own UPI link with the site's fixed recipient.
    return reply({ orderId: id, expiresAt, token: await ticket(key, id, amount) }, 201)
  } catch {
    return unavailable()
  }
}

export default {
  email(message, env) {
    return inbound(message, env, (id, value) => ticket(env.FAMAPP_API_KEY, id, value))
  },
  scheduled(event, env) { return cleanup(env.DB) },
  fetch(request, env) {
    const source = new URL(request.url).pathname.match(/^\/api\/alerts\/(gmail)$/)?.[1]
    if (source) return receive(request, env, source, (id, value) => ticket(env.FAMAPP_API_KEY, id, value))
    return new URL(request.url).pathname === '/api/famapp'
      ? handleFamapp(request, env)
      : env.ASSETS.fetch(request)
  },
}
