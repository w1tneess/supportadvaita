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

  function showToast(message, item = '') {
    setToast(message)
    setCopied(item)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => { setToast(''); setCopied('') }, 2600)
  }

  async function copy(text) {
    if (await writeClipboard(text)) {
      showToast(text === PAYMENT_CONFIG.upiId ? 'UPI ID copied' : text === location.href ? 'Page link copied' : 'Reference copied', text)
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

  function details(showAbout) {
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
      <div className="frame">
        <header className="mast">
          <a href="https://advaitachandra.in/" className="identity">
            <img src={PAYMENT_CONFIG.avatar} alt="" width="34" height="34" />
            Advaita Chandra <ArrowUpRight size={15} />
          </a>
          <button type="button" onClick={share} aria-label="Share page" title="Share page"><Share2 size={18} /></button>
          <button type="button" aria-label={'Switch to '+(theme === 'dark' ? 'light' : 'dark')+' mode'}
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
            {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
          </button>
        </header>
        <main id="support">
          <section className="intro">
            <div>
              <h1>Support <em>my work.</em></h1>
              <p>Help me keep my open-source tools and research archives free for everyone.</p>
            </div>
            <img src={theme === 'dark' ? '/night.webp' : '/valley.webp'} alt="" width="1083" height="715" fetchPriority="high" />
          </section>
          <FamCheckout copy={copy} copied={copied} saveQr={handleDownloadQr} />
        </main>
        <footer className="bottom">
          <span>No platform fee</span>
          <button type="button" onClick={() => details(true)}>My work</button>
          <button type="button" onClick={() => details(false)}>Help & privacy</button>
        </footer>
      </div>
      <div role="status" className="notice">{toast}</div>
      <dialog ref={dialog} aria-labelledby="info-title" className="details">
        <button type="button" aria-label="Close" onClick={() => dialog.current.close()}><X size={20} /></button>
        <h2 id="info-title">{about ? 'My work' : 'Help & privacy'}</h2>
        {about ? <>
          <p>I’m Advaita, a student developer and photographer from West Bengal. I spend my time outside school writing software and researching history.</p>
          <nav>
            <a href="https://github.com/w1tneess/declutter">Declutter · File organizer <ArrowUpRight size={16} /></a>
            <a href="https://oshodocumentary.advaitachandra.in/">Osho documentary archive <ArrowUpRight size={16} /></a>
            <a href="https://advaitachandra.in/projects">Research and other projects <ArrowUpRight size={16} /></a>
          </nav>
          <p>My monthly budget of ₹2,079 covers hosting (₹800), storage (₹450), books (₹650) and domain renewals (₹179).</p>
        </> : <>
          <h3>How to pay</h3>
          <p>Copy <b>{PAYMENT_CONFIG.upiId}</b>, open your UPI app and choose payment by UPI ID. Paste the ID, check the recipient and amount, then confirm in your app. You can also scan or save the QR.</p>
          <h3>Payment status</h3>
          <p>Optional checks send the amount to the site when you copy the ID, save the QR, open the QR on mobile, or click Start check. You can add the reference as a payment note. Alerts may match by amount alone. If the payment is pending or debited, don’t pay again. Check your UPI app.</p>
          <h3>Personal support</h3>
          <p>Contributions go to my personal FamApp account under guardian supervision. No goods or services are provided. This is voluntary personal support, not a charitable donation. Payments are non-refundable except where required by law.</p>
          <h3>Privacy</h3>
          <p>The QR note is generated locally. The gateway processes incoming payment emails and temporarily stores checkout details and transaction fingerprints. Cloudflare may keep request logs. This site saves your theme locally and uses no analytics or tracking cookies.</p>
          <p>For questions, email <a href={'mailto:'+PAYMENT_CONFIG.contactEmail}>{PAYMENT_CONFIG.contactEmail}</a>.</p>
        </>}
      </dialog>
    </div>
  )
}
