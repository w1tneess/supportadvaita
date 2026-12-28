import { useState, useEffect, useRef } from 'react'
import { ArrowUpRight, Moon, Sun, Share2, X } from 'lucide-react'
import FamCheckout from './FamCheckout.jsx'
import { PAYMENT_CONFIG } from '../config/payment.js'
import { generateQrPng } from '../lib/qrcode.js'
import './checkout.css'

export default function SupportPage({ theme, setTheme }) {
  const [copied, setCopied] = useState('')
  const [toast, setToast] = useState('')
  const [about, setAbout] = useState(false)
  const timer = useRef(null)
  const dialog = useRef(null)

  useEffect(() => () => clearTimeout(timer.current), [])

  // Light-dismiss fallback for browsers without native <dialog closedby="any"> (e.g. Safari).
  useEffect(() => {
    const el = dialog.current
    if (!el || 'closedBy' in HTMLDialogElement.prototype) return
    const onBackdropClick = (event) => {
      if (event.target !== el) return
      const rect = el.getBoundingClientRect()
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width
      if (!inside) el.close()
    }
    el.addEventListener('click', onBackdropClick)
    return () => el.removeEventListener('click', onBackdropClick)
  }, [])

  function showToast(message, item = '') {
    setToast(message)
    setCopied(item)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => { setToast(''); setCopied('') }, 2600)
  }

  async function copy(text) {
    if (await writeClipboard(text)) {
      showToast(
        text === PAYMENT_CONFIG.upiId
          ? 'UPI ID copied'
          : text === location.href
            ? 'Page link copied'
            : 'Reference copied',
        text,
      )
    } else showToast('Copy unavailable. Select the text manually.')
  }

  async function share() {
    if (!navigator.share) return copy(location.href)
    try {
      await navigator.share({ title: 'Support Advaita Chandra', url: location.href })
    } catch (error) {
      if (error.name !== 'AbortError') copy(location.href)
    }
  }

  function openModal(showAbout) {
    setAbout(showAbout)
    dialog.current.showModal()
  }

  const writeClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      const previousFocus = document.activeElement
      const ta = document.createElement('textarea')
      ta.value = text
      ta.setAttribute('readonly', '')
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'
      document.body.appendChild(ta)
      ta.select()
      try {
        return document.execCommand('copy')
      } catch {
        return false
      } finally {
        document.body.removeChild(ta)
        previousFocus?.focus?.({ preventScroll: true })
      }
    }
  }

  const handleDownloadQr = async (upiUri, amountLabel) => {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent))
    const blob = await generateQrPng(upiUri, {
      title: PAYMENT_CONFIG.recipientName,
      subtitle: PAYMENT_CONFIG.upiId,
      amount: amountLabel,
    })
    if (!blob) return showToast('Could not create the QR image')
    const suffix = amountLabel.replace(/[^0-9]/g, '')
    const filename = `upi-qr-advaita-${suffix || 'any-amount'}.png`

    // iOS Safari ignores <a download> for images; the share sheet offers "Save Image" instead
    if (isIOS) {
      const file = new File([blob], filename, { type: 'image/png' })
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file] })
        } catch {
          // User dismissed the share sheet
        }
        return
      }
    }

    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    showToast('QR downloaded')
  }

  return (
    <div className="support-page">
      <header className="top">
        <a href="https://advaitachandra.in/" className="brand">
          <img src={PAYMENT_CONFIG.avatar} alt="" width="28" height="28" />
          Advaita Chandra
        </a>
        <button type="button" className="icon-btn" onClick={share} aria-label="Share page" title="Share page">
          <Share2 size={17} />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label={'Switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' mode'}
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={17} />}
        </button>
      </header>

      <main id="support" className="center">
        <div className="heading">
          <h1>Support my work.</h1>
          <p>Voluntary personal support via UPI. No fees, no tracking.</p>
        </div>
        <FamCheckout copy={copy} copied={copied} saveQr={handleDownloadQr} />
      </main>

      <footer className="foot">
        <span>₹0 platform fee</span>
        <button type="button" onClick={() => openModal(true)}>My work</button>
        <button type="button" onClick={() => openModal(false)}>Help & privacy</button>
      </footer>

      <div role="status" className="toast">{toast}</div>

      <dialog ref={dialog} closedby="any" aria-labelledby="info-title" className="modal">
        <button type="button" aria-label="Close" onClick={() => dialog.current.close()}><X size={18} /></button>
        <h2 id="info-title">{about ? 'My work' : 'Help & privacy'}</h2>
        {about ? (
          <>
            <p>I’m Advaita, a 16-year-old student, developer, and photographer from West Bengal building ad-free tools and research archives.</p>
            <nav>
              <a href="https://github.com/w1tneess/declutter">Declutter · File organizer <ArrowUpRight size={15} /></a>
              <a href="https://oshodocumentary.advaitachandra.in/">Osho documentary archive <ArrowUpRight size={15} /></a>
              <a href="https://advaitachandra.in/projects">All projects <ArrowUpRight size={15} /></a>
            </nav>
            <p>Monthly costs: ₹2,079 (hosting ₹800, books ₹650, storage ₹450, domains ₹179).</p>
          </>
        ) : (
          <>
            <h3>How to pay</h3>
            <p>Copy <b>{PAYMENT_CONFIG.upiId}</b>, open your UPI app, paste the ID, check the recipient and amount, and confirm. On desktop, scan the QR directly.</p>
            <h3>Payment status</h3>
            <p>Optional checks send the amount when you copy the ID, save the QR, open the QR on mobile, or click Start check. Alerts may match by amount alone. If debited, don’t pay again.</p>
            <h3>Personal support</h3>
            <p>Sent to my personal FamApp account under guardian supervision. Not a charitable donation or purchase; no goods or services are provided. Non-refundable except where required by law.</p>
            <h3>Privacy</h3>
            <p>The QR note is generated locally. The gateway checks incoming payment emails in memory and temporarily stores checkout details and transaction fingerprints. No analytics or tracking cookies—only your theme is saved locally.</p>
            <p>Questions: <a href={'mailto:' + PAYMENT_CONFIG.contactEmail}>{PAYMENT_CONFIG.contactEmail}</a>.</p>
          </>
        )}
      </dialog>
    </div>
  )
}
