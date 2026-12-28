import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Copy, Download, Pencil, QrCode } from 'lucide-react'
import { PAYMENT_CONFIG, parseAmount, formatInr } from '../config/payment.js'
import { generateQrSvg } from '../lib/qrcode.js'

const endpoint = '/api/famapp'
const messages = {
  STARTING: 'Starting payment check…',
  PENDING: 'Waiting for a payment alert',
  RETRY: 'Checking again shortly…',
  PAID: 'A matching alert arrived. Thank you!',
  EXPIRED: 'Status check ended. Check your UPI app.',
  CANCELLED: 'Status check cancelled.',
  ERROR: 'Status unavailable. Check your UPI app.',
}
const PRESETS = [
  { amount: '50', label: 'Chai' },
  { amount: '150', label: 'Book' },
  { amount: '500', label: 'Server' },
]

const desktopQr = () => typeof window !== 'undefined' && window.matchMedia('(min-width: 731px)').matches

export default function FamCheckout({ copy, copied, saveQr, selection, slipRef }) {
  const [value, setValue] = useState('150')
  const [custom, setCustom] = useState(false)
  const [qr, setQr] = useState(desktopQr)
  const [openAmount, setOpenAmount] = useState(false)
  const [hasCopied, setHasCopied] = useState(false)
  const [note, setNote] = useState('')
  const [enabled, setEnabled] = useState(false)
  const [track, setTrack] = useState(true)
  const [session, setSession] = useState(null)
  const [status, setStatus] = useState('')
  const [seconds, setSeconds] = useState(0)
  const [code, setCode] = useState(null)
  const input = useRef(null)
  const pending = useRef(new Map())
  const current = useRef(null)
  const amount = parseAmount(value)
  const label = amount ? formatInr(amount) : '—'
  const qrLabel = openAmount ? 'Any amount' : label
  const reference = [session?.orderId, note.trim()].filter(Boolean).join(' ')
  const uri = PAYMENT_CONFIG.buildUpiUri(amount, reference, { withAmount: !openAmount })
  const paid = status === 'PAID'
  const waiting = ['PENDING', 'RETRY'].includes(status)
  const clock = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
  const showGalleryLimit = Boolean(amount && amount > 2000)

  async function post(payload, signal) {
    const result = await fetch(endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload), signal: AbortSignal.any([signal, AbortSignal.timeout(7000)]),
    })
    if (!result.ok) throw new Error('Status unavailable')
    return result.json()
  }

  useEffect(() => {
    const controller = new AbortController()
    fetch(endpoint, { signal: controller.signal })
      .then(response => response.json())
      .then(data => setEnabled(data.enabled === true))
      .catch(() => {})
    return () => {
      controller.abort()
      current.current?.abort()
    }
  }, [])

  function reset() {
    current.current?.abort()
    setSession(null)
    setStatus('')
    setCode(null)
    setHasCopied(false)
  }

  function choose(next, other) {
    if (next !== value) reset()
    setValue(next)
    setCustom(other)
  }

  // Allow editorial tier rows lower on the page to prefill this slip smoothly.
  useEffect(() => {
    if (!selection?.seq) return
    const next = String(selection.amount)
    const isPreset = PRESETS.some(p => p.amount === next)
    reset()
    setValue(next)
    setCustom(!isPreset)
  }, [selection])

  async function start() {
    if (!enabled || !track || !amount || status) return
    const controller = new AbortController()
    current.current = controller
    const { signal } = controller
    setStatus('STARTING')
    try {
      let order = pending.current.get(amount)
      if (!order || order.expiresAt <= Date.now()) {
        order = await post({ amount }, signal)
        if (!/^FAM_[0-9A-F]{8}$/.test(order?.orderId) || !order.token || !Number.isFinite(order.expiresAt)) throw new Error('Invalid order')
        pending.current.set(amount, order)
      }
      if (signal.aborted) return
      setSession({ ...order, amount })
      setSeconds(Math.max(0, Math.ceil((order.expiresAt - Date.now()) / 1000)))
      setStatus('PENDING')
    } catch {
      if (!signal.aborted) setStatus('ERROR')
    }
  }

  useEffect(() => {
    if (!qr || !amount || status === 'STARTING' || paid) return
    let cancelled = false
    generateQrSvg(uri, 'light').then(svg => {
      if (!cancelled) setCode({ uri, svg })
    })
    return () => { cancelled = true }
  }, [qr, uri, amount, status, paid])

  useEffect(() => {
    if (!session?.token) return
    const { amount, orderId, token, expiresAt } = session
    const controller = new AbortController()
    const { signal } = controller
    let timer
    const tick = setInterval(() => setSeconds(Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000))), 1000)
    const stop = () => {
      clearInterval(tick)
      clearTimeout(timer)
      clearTimeout(expiry)
      controller.abort()
    }
    const expiry = setTimeout(() => {
      stop()
      setStatus('EXPIRED')
    }, Math.max(0, expiresAt - Date.now()))
    async function poll() {
      timer = null
      try {
        const result = await post({ amount, orderId, token }, signal)
        if (signal.aborted) return
        setStatus(result.status)
        if (result.status !== 'PENDING') {
          pending.current.delete(amount)
          return stop()
        }
      } catch {
        if (signal.aborted) return
        setStatus('RETRY')
      }
      timer = setTimeout(poll, 5000)
    }
    function resume() {
      if (document.hidden || signal.aborted || !timer) return
      clearTimeout(timer)
      if (Date.now() >= expiresAt) {
        stop()
        setStatus('EXPIRED')
      } else poll()
    }
    document.addEventListener('visibilitychange', resume)
    timer = setTimeout(poll, 1500)
    return () => {
      document.removeEventListener('visibilitychange', resume)
      stop()
    }
  }, [session])

  return (
    <aside ref={slipRef} id="support-slip" className="slip" aria-label="Support via UPI">
      <div className="slip-meta">
        <span>Support Slip · No. 01</span>
        <strong>₹0 platform fee</strong>
      </div>

      <div className="amount-heading">
        <label htmlFor="custom-amount">Your contribution</label>
        <span>INR · whole rupees</span>
      </div>

      <div className="amount-edit">
        <span aria-hidden="true">₹</span>
        <input
          id="custom-amount"
          ref={input}
          value={value}
          inputMode="numeric"
          autoComplete="off"
          placeholder="0"
          maxLength={7}
          onFocus={event => event.target.select()}
          onChange={event => choose(event.target.value, true)}
          aria-invalid={!amount}
          aria-describedby={!amount ? 'amount-error' : undefined}
        />
        <button
          type="button"
          aria-label="Edit amount"
          onClick={() => { input.current.focus(); input.current.select() }}
        >
          <Pencil size={16} />
        </button>
      </div>

      {!amount && <p id="amount-error" role="alert">Use whole rupees from ₹1 to ₹1,00,000.</p>}

      <div className="choices" role="group" aria-label="Choose an amount">
        {PRESETS.map(p => (
          <button
            type="button"
            key={p.amount}
            aria-pressed={!custom && value === p.amount}
            onClick={() => choose(p.amount, false)}
          >
            <strong>₹{p.amount}</strong>
            <small>{p.label}</small>
          </button>
        ))}
        <button
          type="button"
          aria-pressed={custom}
          onClick={() => { setCustom(true); input.current.focus(); input.current.select() }}
        >
          <strong>Other</strong>
          <small>Custom</small>
        </button>
      </div>

      <div className="payment-options">
        {paid ? (
          <div className="thanks"><Check size={20} />{messages.PAID}</div>
        ) : (
          <>
            <button
              type="button"
              disabled={!amount}
              className="primary"
              onClick={() => {
                copy(PAYMENT_CONFIG.upiId)
                setHasCopied(true)
                start()
              }}
            >
              {copied === PAYMENT_CONFIG.upiId
                ? <><Check size={18} /> UPI ID copied</>
                : <><Copy size={17} /> Copy UPI ID</>}
              <span>{PAYMENT_CONFIG.upiId}</span>
            </button>

            <div className={hasCopied ? 'hint copied-guide' : 'hint'}>
              <div className="apps" aria-hidden="true">
                {['gpay', 'phonepe', 'paytm'].map(app => (
                  <img key={app} src={'/' + app + '.png'} width="24" height="24" alt="" />
                ))}
              </div>
              <p>
                {hasCopied
                  ? <>Open your UPI app, paste <b>{PAYMENT_CONFIG.upiId}</b>{amount ? <>, enter <b>{label}</b></> : ''}, and confirm.</>
                  : <>Paste the ID in your UPI app{amount ? <> and pay <b>{label}</b></> : ''}.</>}
              </p>
            </div>

            <button
              type="button"
              disabled={!amount}
              className="scan"
              aria-expanded={qr}
              aria-controls="qr"
              onClick={() => {
                if (!qr) start()
                setQr(!qr)
              }}
            >
              <QrCode size={18} /> Scan QR code <ChevronDown size={16} />
            </button>

            <div id="qr" hidden={!qr}>
              {qr && code?.uri === uri && status !== 'STARTING' ? (
                code.svg ? (
                  <>
                    <div
                      className="qr-image"
                      role="img"
                      aria-label={'UPI QR for ' + qrLabel + ' to ' + PAYMENT_CONFIG.upiId}
                      dangerouslySetInnerHTML={{ __html: code.svg }}
                    />
                    <div className="qr-side">
                      <b>{qrLabel}</b>
                      <p>{openAmount ? 'Scan and type your amount in the app.' : 'Scan live with any UPI app or save the card.'}</p>
                      <button
                        type="button"
                        onClick={() => { start(); saveQr(uri, openAmount ? 'Any amount' : label) }}
                      >
                        <Download size={14} /> Save QR
                      </button>
                      {showGalleryLimit && (
                        <p className="qr-note">Saved-image scans cap at ₹2,000 under UPI rules. Scan live or copy the ID above.</p>
                      )}
                    </div>
                    <label>
                      Payment note (optional)
                      <input
                        type="text"
                        value={note}
                        placeholder="Your name or a short note"
                        maxLength={session ? 37 : 50}
                        onChange={event => setNote(event.target.value)}
                      />
                    </label>
                    <label className="qr-option">
                      <input
                        type="checkbox"
                        checked={openAmount}
                        onChange={event => setOpenAmount(event.target.checked)}
                      />
                      Let me type the amount in my UPI app
                    </label>
                  </>
                ) : (
                  <p>QR unavailable. Copy the UPI ID above.</p>
                )
              ) : (
                qr && <p>Preparing QR…</p>
              )}
            </div>
          </>
        )}
      </div>

      {enabled && !status && (
        <div className="tracking-row">
          <label className="tracking">
            <input
              type="checkbox"
              checked={track}
              onChange={event => setTrack(event.target.checked)}
            />
            Check for a payment alert
          </label>
          {track && qr && amount && (
            <button type="button" className="track-start" onClick={start}>
              Start check
            </button>
          )}
        </div>
      )}

      <div role="status" className="check-result">
        {status && (
          <>
            {!paid && <p>{messages[status]} {waiting && <b>{clock}</b>}</p>}
            {waiting && (
              <button type="button" onClick={() => copy(session.orderId)}>
                {copied === session.orderId ? 'Copied' : 'Optional ref'} <b>{session.orderId}</b> <Copy size={12} />
              </button>
            )}
            <small>Check your app for the final result. If debited, don’t pay again.</small>
          </>
        )}
      </div>
    </aside>
  )
}
