import { useState, useEffect, useRef } from 'react'
import { ArrowUpRight, Moon, Sun, Share2, X } from 'lucide-react'
import FamCheckout from './FamCheckout.jsx'
import { PAYMENT_CONFIG } from '../config/payment.js'
import { generateQrPng } from '../lib/qrcode.js'
import './checkout.css'

const TIERS = [
  {
    amount: 50,
    label: '₹50',
    title: 'A cup of chai',
    desc: 'Fuel for late-night debugging and quiet reading after school hours.',
  },
  {
    amount: 150,
    label: '₹150',
    title: 'A book from the stack',
    desc: 'Helps buy a physical copy of philosophy, literature, or computer science.',
  },
  {
    amount: 500,
    label: '₹500',
    title: 'Domain & server lifeline',
    desc: 'Covers hosting, domain renewals, and API quotas that keep projects online.',
  },
  {
    amount: 1000,
    label: '₹1,000+',
    title: 'Hardware & storage',
    desc: 'Eases upkeep for disks, repairs, and photography gear across projects.',
  },
]

const WORKS = [
  {
    tag: 'Technology · React, TypeScript',
    title: 'Aperture',
    href: 'https://advaitachandra.in/projects',
    desc: 'An ad-free web app to save reels, videos, photos, and full carousels cleanly without logins or pop-ups.',
    limit: 'Runs on free hosting with daily caps; platforms change extractors often, so private posts and stories are never fetched.',
  },
  {
    tag: 'Research · Next.js, Archive',
    title: 'Osho Documentary',
    href: 'https://oshodocumentary.advaitachandra.in/',
    desc: 'An impartial, evidence-graded archival inquiry with timelines, primary sources, and documented context.',
    limit: 'Secondary accounts are heavily polarized; primary legal and audio records are given precedence over memoirs.',
  },
  {
    tag: 'Utility · Python, Windows',
    title: 'Declutter',
    href: 'https://github.com/w1tneess/declutter',
    desc: 'A lightweight utility to safely organize messy directories and spot duplicate or large files with a preview step.',
    limit: 'Built primarily for local Windows workflows; does not perform cloud syncing or background indexing.',
  },
]

export default function SupportPage({ theme, setTheme }) {
  const [copied, setCopied] = useState('')
  const [toast, setToast] = useState('')
  const [selection, setSelection] = useState(null)
  const timer = useRef(null)
  const dialog = useRef(null)
  const slipRef = useRef(null)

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

  function pickTier(amount) {
    setSelection({ amount, seq: Date.now() })
    slipRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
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
      <div className="folio">
        <header className="masthead">
          <a href="https://advaitachandra.in/" className="brand">
            <img src={PAYMENT_CONFIG.avatar} alt="" width="34" height="34" />
            <span className="brand-text">
              <span className="brand-name">Advaita Chandra</span>
              <span className="brand-gloss" lang="sa">अद्वैत · “not two”</span>
            </span>
          </a>
          <span className="folio-num" aria-hidden="true">p. 1 / 1</span>
          <button type="button" className="icon-btn" onClick={share} aria-label="Share page" title="Share page">
            <Share2 size={17} />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label={'Switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' mode'}
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </header>

        <main id="support">
          <section className="spread" aria-label="Support introduction and payment slip">
            <div className="letter">
              <p className="eyebrow">Voluntary support · ex duris gloria</p>
              <h1>Keep the <em>pages</em> open.</h1>
              <p className="letter-lead">
                I’m Advaita (online, <b>w1tneess</b>)—a 16-year-old student, developer, and photographer
                from West Bengal. I build ad-free tools, archival research, and quiet corners of the web
                between school hours. No paywalls, no pop-ups, no tracking.
              </p>
              <blockquote className="epigraph">
                “To create is to live twice.” <cite>— Albert Camus</cite>
              </blockquote>

              <figure className="plate">
                <img
                  src={theme === 'dark' ? '/desk-dark.webp' : '/desk-light.webp'}
                  alt="Minimal ink sketch of an open linen notebook with a cobalt ribbon, fountain pen, steaming cup of chai, and a compact rangefinder camera"
                  width="1200"
                  height="675"
                  fetchPriority="high"
                />
                <figcaption>Fig. 1 — notebook, fountain pen, chai, rangefinder.</figcaption>
              </figure>

              <div className="ledger" aria-label="Monthly operating costs">
                <div className="ledger-head">
                  <span>Open monthly ledger</span>
                  <strong>₹2,079 / mo</strong>
                </div>
                <div className="ledger-bar" aria-hidden="true">
                  <span className="seg-hosting" />
                  <span className="seg-books" />
                  <span className="seg-storage" />
                  <span className="seg-domains" />
                </div>
                <div className="ledger-grid">
                  <div className="ledger-item">
                    <span className="ledger-label"><i className="ledger-swatch s1" aria-hidden="true" />Hosting</span>
                    <b>₹800</b>
                  </div>
                  <div className="ledger-item">
                    <span className="ledger-label"><i className="ledger-swatch s2" aria-hidden="true" />Books</span>
                    <b>₹650</b>
                  </div>
                  <div className="ledger-item">
                    <span className="ledger-label"><i className="ledger-swatch s3" aria-hidden="true" />Storage</span>
                    <b>₹450</b>
                  </div>
                  <div className="ledger-item">
                    <span className="ledger-label"><i className="ledger-swatch s4" aria-hidden="true" />Domains</span>
                    <b>₹179</b>
                  </div>
                </div>
              </div>
            </div>

            <FamCheckout
              copy={copy}
              copied={copied}
              saveQr={handleDownloadQr}
              selection={selection}
              slipRef={slipRef}
            />
          </section>

          <section className="band" aria-labelledby="tiers-title">
            <div className="band-head">
              <span className="band-kicker">01 · Contribution index</span>
              <h2 id="tiers-title" className="band-title">Where a note of support goes.</h2>
            </div>
            <ul className="tier-list">
              {TIERS.map(tier => (
                <li key={tier.amount}>
                  <button type="button" className="tier-row" onClick={() => pickTier(tier.amount)}>
                    <span className="tier-amount">{tier.label}</span>
                    <span className="tier-body">
                      <strong>{tier.title}</strong>
                      <span>{tier.desc}</span>
                    </span>
                    <span className="tier-action">Select <ArrowUpRight size={13} /></span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="band" aria-labelledby="work-title">
            <div className="band-head">
              <span className="band-kicker">02 · Selected work</span>
              <h2 id="work-title" className="band-title">Built openly, with its limits listed.</h2>
            </div>
            <div className="work-list">
              {WORKS.map(item => (
                <article className="work-item" key={item.title}>
                  <span className="work-tag">{item.tag}</span>
                  <h3>
                    <a href={item.href}>{item.title} <ArrowUpRight size={18} /></a>
                  </h3>
                  <p>{item.desc}</p>
                  <p className="work-limit"><b>Limits</b>{item.limit}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="band" aria-labelledby="terms-title">
            <div className="band-head">
              <span className="band-kicker">03 · Plain terms</span>
              <h2 id="terms-title" className="band-title">What this is, and what it isn’t.</h2>
            </div>
            <div className="terms-grid">
              <div className="terms-col">
                <h3>What this is</h3>
                <ul>
                  <li>Voluntary personal support sent by UPI to <b>{PAYMENT_CONFIG.upiId}</b>.</li>
                  <li>Operated on a FamApp account with parental/guardian permission and supervision.</li>
                  <li>Zero platform fee charged by this site. Your UPI app may apply its own limits.</li>
                  <li>Questions or payment issues: <a href={'mailto:' + PAYMENT_CONFIG.contactEmail}>{PAYMENT_CONFIG.contactEmail}</a>.</li>
                </ul>
              </div>
              <div className="terms-col">
                <h3>What this isn’t</h3>
                <ul>
                  <li>Not a charitable donation, tax-deductible gift, purchase, or commercial transaction.</li>
                  <li>No goods, perks, or services are provided in exchange.</li>
                  <li>Payments are non-refundable except where required by law.</li>
                  <li>No analytics, no tracking cookies—only your light/dark theme is stored locally.</li>
                </ul>
              </div>
            </div>
          </section>
        </main>

        <footer className="colophon">
          <span className="colophon-note">© 2026 Advaita Chandra <em>ex duris gloria</em></span>
          <a href="https://advaitachandra.in/">advaitachandra.in</a>
          <a href="https://github.com/w1tneess">GitHub</a>
          <a href="https://x.com/w1tneess_">X</a>
          <button type="button" onClick={() => dialog.current.showModal()}>Help & privacy</button>
        </footer>
      </div>

      <div role="status" className="notice">{toast}</div>

      <dialog ref={dialog} closedby="any" aria-labelledby="info-title" className="details">
        <button type="button" aria-label="Close" onClick={() => dialog.current.close()}><X size={19} /></button>
        <h2 id="info-title">Help & privacy</h2>
        <h3>How to pay</h3>
        <p>Copy <b>{PAYMENT_CONFIG.upiId}</b>, open your UPI app and choose payment by UPI ID. Paste the ID, check the recipient and amount, then confirm in your app. On desktop, scan the live QR directly.</p>
        <h3>Payment status</h3>
        <p>Optional checks send the amount to the site when you copy the ID, save the QR, open the QR on mobile, or click Start check. You can add the reference as a payment note. Alerts may match by amount alone. If the payment is pending or debited, don’t pay again. Check your UPI app.</p>
        <h3>Personal support</h3>
        <p>Contributions go to my personal FamApp account under guardian supervision. No goods or services are provided. This is voluntary personal support, not a charitable donation. Payments are non-refundable except where required by law.</p>
        <h3>Privacy</h3>
        <p>The QR note is generated locally. The gateway processes incoming payment emails in memory and temporarily stores checkout details and transaction fingerprints for up to 24 hours. Cloudflare may keep request logs. This site saves only your theme locally and uses no analytics or tracking cookies.</p>
        <p>For questions, email <a href={'mailto:' + PAYMENT_CONFIG.contactEmail}>{PAYMENT_CONFIG.contactEmail}</a>.</p>
      </dialog>
    </div>
  )
}
