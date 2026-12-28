import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Copy, Download, Pencil, QrCode } from 'lucide-react'
import { PAYMENT_CONFIG, parseAmount, formatInr } from '../config/payment.js'
import { generateQrSvg } from '../lib/qrcode.js'

const endpoint = '/api/famapp'
const messages = {
  STARTING: 'Starting payment check…',
  PENDING: 'Waiting for a payment alert',
  RETRY: 'Checking again shortly…',
  PAID: 'Payment alert received. Thank you!',
  EXPIRED: 'Status check ended. Check your UPI app.',
  CANCELLED: 'Status check cancelled.',
  ERROR: 'Status unavailable. Check your UPI app.',
}
const PRESETS = ['50', '150', '500']

const DESKTOP_MQ = '(min-width: 760px)'
const isDesktop = () => typeof window !== 'undefined' && window.matchMedia(DESKTOP_MQ).matches

export default function FamCheckout({ copy, copied, saveQr }) {
  const [value, setValue] = useState('150')
  const [custom, setCustom] = useState(false)
  const [qr, setQr] = useState(isDesktop)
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
    const mq = window.matchMedia(DESKTOP_MQ)
    const onChange = (event) => {
      if (event.matches) setQr(true)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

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
    <section className={paid ? 'checkout is-paid' : 'checkout'} aria-label="Support via UPI">
      <div className="col-main">
        <div className="heading">
          <h1>Support my work.</h1>
          <p>Voluntary personal support via UPI. No fees, no tracking.</p>
        </div>

        <div className="amount-row">
          <label htmlFor="custom-amount">Amount</label>
          <span>INR</span>
        </div>

        <div className="amount-input">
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
            <Pencil size={15} />
          </button>
        </div>

        {!amount && <p id="amount-error" role="alert">Use whole rupees from ₹1 to ₹1,00,000.</p>}

        <div className="presets" role="group" aria-label="Choose an amount">
          {PRESETS.map(n => (
            <button
              type="button"
              key={n}
              aria-pressed={!custom && value === n}
              onClick={() => choose(n, false)}
            >
              ₹{n}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={custom}
            onClick={() => { setCustom(true); input.current.focus(); input.current.select() }}
          >
            Other
          </button>
        </div>

        {paid ? (
          <div className="paid-box"><Check size={18} />{messages.PAID}</div>
        ) : (
          <>
            <button
              type="button"
              disabled={!amount}
              className="pay-btn"
              onClick={() => {
                copy(PAYMENT_CONFIG.upiId)
                setHasCopied(true)
                start()
              }}
            >
              {copied === PAYMENT_CONFIG.upiId
                ? <><Check size={17} /> UPI ID copied</>
                : <><Copy size={16} /> Copy UPI ID</>}
              <span>{PAYMENT_CONFIG.upiId}</span>
            </button>

            <div className={hasCopied ? 'hint copied' : 'hint'}>
              <div className="apps" aria-hidden="true">
                {['gpay', 'phonepe', 'paytm'].map(app => (
                  <img key={app} src={'/' + app + '.png'} width="22" height="22" alt="" />
                ))}
              </div>
              <p>
                {hasCopied
                  ? <>Open your UPI app, paste <b>{PAYMENT_CONFIG.upiId}</b>{amount ? <>, enter <b>{label}</b></> : ''}, and confirm.</>
                  : <>Paste in your UPI app{amount ? <> and pay <b>{label}</b></> : ''}.</>}
              </p>
            </div>
          </>
        )}
      </div>

      {!paid && (
        <div className="col-qr">
          <p className="qr-kicker">Scan to pay</p>
          <button
            type="button"
            disabled={!amount}
            className="qr-toggle"
            aria-expanded={qr}
            aria-controls="qr"
            onClick={() => {
              if (!qr) start()
              setQr(!qr)
            }}
          >
            <QrCode size={17} /> Scan QR code <ChevronDown size={16} />
          </button>

          <div id="qr" hidden={!qr}>
            {qr && code?.uri === uri && status !== 'STARTING' ? (
              code.svg ? (
                <>
                  <div
                    className="qr-box"
                    role="img"
                    aria-label={'UPI QR for ' + qrLabel + ' to ' + PAYMENT_CONFIG.upiId}
                    dangerouslySetInnerHTML={{ __html: code.svg }}
                  />
                  <div className="qr-info">
                    <div className="qr-meta">
                      <b>{qrLabel}</b>
                      <p>{openAmount ? 'Type your amount in the app.' : 'Scan live with any UPI app.'}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => { start(); saveQr(uri, openAmount ? 'Any amount' : label) }}
                    >
                      <Download size={13} /> Save QR
                    </button>
                  </div>
                  {showGalleryLimit && (
                    <p className="qr-note">Saved-image scans cap at ₹2,000 under UPI rules. Scan live or copy the ID.</p>
                  )}
                  <label className="qr-field">
                    Note (optional)
                    <input
                      type="text"
                      value={note}
                      placeholder="Your name or message"
                      maxLength={session ? 37 : 50}
                      onChange={event => setNote(event.target.value)}
                    />
                  </label>
                  <label className="qr-opt">
                    <input
                      type="checkbox"
                      checked={openAmount}
                      onChange={event => setOpenAmount(event.target.checked)}
                    />
                    Let me type the amount in my UPI app
                  </label>
                </>
              ) : (
                <p className="qr-fallback">QR unavailable. Copy the UPI ID instead.</p>
              )
            ) : (
              qr && <p className="qr-fallback">{amount ? 'Preparing QR…' : 'Enter a valid amount to generate a QR.'}</p>
            )}
          </div>

          {enabled && !status && (
            <div className="track-row">
              <label className="track-label">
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

          <div role="status" className="status-box">
            {status && (
              <>
                <p>{messages[status]} {waiting && <b>{clock}</b>}</p>
                {waiting && (
                  <button type="button" onClick={() => copy(session.orderId)}>
                    {copied === session.orderId ? 'Copied' : 'Optional ref'} <b>{session.orderId}</b> <Copy size={12} />
                  </button>
                )}
                <small>Check your app for the final result. If debited, don’t pay again.</small>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
