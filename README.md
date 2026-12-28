# Support My Work — Advaita Chandra (`supportadvaita`)

> *"To create is to live twice."* — Albert Camus

Hi, I'm **Advaita Chandra** (known online as **Wit**). I am a 16-year-old student, independent developer, and photographer from West Bengal, India, currently studying in Class 10 (CBSE).

I spend most of my time outside school building software, experimenting with web technologies and AI, reading existential philosophy, and documenting the world through street and everyday photography.

This repository powers **supportadvaita** — a page for voluntary personal support via UPI. No platform fee is charged by this website.

---

## ⚡ Voluntary Personal Support (UPI)

Support is sent by UPI in Indian rupees. Direct UPI is always available. Optional status checks use a self-hosted gateway. This site charges no platform fee, but your UPI app or bank may apply its own limits, checks, or policies.

| Detail | Information |
| :--- | :--- |
| **UPI ID** | `advaita@fam` |
| **Provider** | FamPay / FamApp UPI ID (FamPay is not affiliated with, and does not endorse, this website) |
| **Beneficiary** | Advaita Chandra (minor; FamPay account operated with parental/guardian permission and supervision) |
| **Payment page** | [support.advaitachandra.in](https://support.advaitachandra.in) |
| **Apps** | Copy the UPI ID into your app or scan the generated QR. |
| **Amounts** | Whole rupees, ₹1 to ₹1,00,000 |
| **Questions / payment issues** | [advaita974@gmail.com](mailto:advaita974@gmail.com) |

> **Voluntary personal support.** Contributions are sent by UPI to a FamPay UPI ID operated by Advaita Chandra with parental/guardian permission and supervision. This is a voluntary personal contribution — not a charitable donation, purchase, or commercial transaction. No goods or services are provided in exchange. This website charges no platform fee. Your UPI app may apply its own limits, security checks, or policies. Payments are voluntary and non-refundable except where required by law. Questions or payment issues: advaita974@gmail.com

---

## 🥀 Why I Need Your Support

Building things on the internet while being a high school student comes with real financial friction:

1. **Server & Cloud Costs**: Keeping my personal digital garden ([advaitachandra.in](https://advaitachandra.in)), interactive platforms ([osho-documentary](https://github.com/w1tneess/osho-documentary)), database instances, and experimental tools running requires recurring domain and hosting renewals.
2. **Learning & Books**: I read deeply into philosophy (J. Krishnamurti, Albert Camus, Dostoevsky, Nietzsche, Kafka), history, and computer science. Quality physical books, papers, and courses cost real money.
3. **Hardware & Photography Gear**: Developing software, testing builds, and capturing photography requires hardware upkeep, storage disks, and equipment maintenance.
4. **No Intrusive Ads or Paywalls**: I refuse to put annoying pop-up ads, affiliate clickbait, or artificial paywalls on my websites. I believe the internet should be quiet, beautifully crafted, and open to all.

Because I don't have a salaried job or corporate backing, **voluntary support from people who appreciate what I build is what keeps me going**.

---

## 🍵 What Your Contribution Fuels

Contributions are voluntary and nothing is provided in exchange; here is roughly how support gets used:

- **₹50 — *A Cup of Chai***  
  Fuel for late-night coding, debugging sessions, and quiet reflection after a long day of school.
- **₹150 — *A Good Book / Reading Fund***  
  Helps me buy a physical copy of a philosophical text, literature, or programming book.
- **₹500 — *Domain & Server Lifeline***  
  Funds domain renewals, cloud compute, or API tokens to keep my software experiments live on the internet.
- **₹1,000+ — *Hardware & Storage***  
  Substantial backing that relieves financial stress, helping me afford necessary hardware repairs, photography storage, and focus on ambitious open-source projects.
- **Custom Amount**  
  Any amount you feel comfortable contributing. Everything is appreciated.

---

## 🔨 Proof of Work (What I've Built)

Here is what your support fuels:

- **[advaitachandra.in](https://advaitachandra.in)** — My personal digital home: public notebook, essays on philosophy, data architecture notes, and photography.
- **[osho-documentary](https://github.com/w1tneess/osho-documentary)** — An interactive archival documentary exploring Osho and Rajneeshpuram with timelines, maps, and primary sources. Built with Next.js & TypeScript.
- **[declutter](https://github.com/w1tneess/declutter)** — A lightweight Windows utility in Python to safely organize messy directories, detect duplicate/large files, with instant preview before action.
- **Ongoing Experiments** — AI tools, creative computing, algorithmic art, and open-source utilities.

---

## 🛠️ Tech Stack & Development

**Stack:** React 19 · Vite · Tailwind CSS v4 · Lucide React · `qrcode`

- One screen for the amount and UPI ID, with an optional QR panel. The site does not try to open a payment app.
- Select a preset or enter a whole amount from ₹1 to ₹1,00,000. Copy the ID, paste it into a UPI app, verify the recipient and pay there.
- When enabled, status checks begin on copy or QR expansion. A QR encodes the amount and optional reference and note. The user can save it as a PNG.
- Light and dark themes are supported. Only the theme is stored in localStorage.
- The small app icons illustrate where to paste the ID. App icons are served locally from their respective Google Play listings for [Google Pay](https://play.google.com/store/apps/details?id=com.google.android.apps.nbu.paisa.user), [PhonePe](https://play.google.com/store/apps/details?id=com.phonepe.app) and [Paytm](https://play.google.com/store/apps/details?id=net.one97.paytm). App names and logos belong to their owners.

```bash
npm install
npm run dev      # local dev server
npm run build    # production build -> dist/
npm run preview  # serve the production build
npm test         # unit tests for UPI payloads, notes and the gateway
```

Key files: `src/components/SupportPage.jsx` (page), `src/config/payment.js` (UPI ID, UPI link builder), `src/lib/qrcode.js` (QR SVG + downloadable pay card), `src/hooks/useTheme.js` (theme).

Production is built and deployed by **Cloudflare Workers Builds** (Worker `paytoadvaita`, configured by `wrangler.jsonc`); headers come from `public/_headers`. `.github/workflows/deploy.yml` only verifies the build and uploads the verified bundle; its Cloudflare Pages deploy step does nothing unless `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` are set. No Vercel deployment exists; `vercel.json` is a leftover whose headers duplicate `public/_headers`. `public/404.html` makes unknown paths return a real 404.

Notes are limited to letters (including Bengali), digits and basic punctuation. Before changing how the note (`tn`) is built, test a non-ASCII note in real UPI apps (GPay, PhonePe, Paytm, BHIM, FamApp): the unit tests prove the encoding, not that every app displays it.

---

## 📬 Leave a Note / Get in Touch

If you send support, please feel free to reach out with a book recommendation, feedback on my projects, or just to say hello:

- **Email**: [advaita974@gmail.com](mailto:advaita974@gmail.com)
- **Twitter / X**: [@w1tneess_](https://x.com/w1tneess_)
- **Instagram**: [@adva1ta_](https://instagram.com/adva1ta_)
- **Website**: [advaitachandra.in](https://advaitachandra.in)

Thank you for helping a young student and builder stay independent.

## FamApp status updates on Cloudflare

The production Worker is paytoadvaita at https://support.advaitachandra.in. It uses D1 database supportadvaita-alerts. This version adapts the FamApp gateway checkout to Workers. No Node host, IMAP password or external AI service is needed. Direct UPI stays available. Start an optional checkout before paying and keep the reference unchanged.

### Activate Gmail

1. In the Gmail account receiving FamApp alerts, open [Google Apps Script](https://script.google.com/home/start) and create a private standalone project. Do not share the project or deploy it as a web app.
2. Replace Code.gs with the supplied setup/Code.gs. Under Project Settings, enable the option to show appsscript.json in the editor. Replace that file with setup/appsscript.json. Save both. The manifest enables the advanced Gmail service. A custom Google Cloud project also needs the Gmail API enabled.
3. In Project Settings, add a Script Property named GMAIL_KEY. Paste just its value from the private setup file. Keep the keys out of source code, screenshots and GitHub.
4. Select install in the editor, click Run and review the Google permission screen. The script needs read access to Gmail, external requests and permission to manage its timer. Gmail read access covers the mailbox. The code searches recent credit messages from no-reply@famapp.in (including Spam, excluding Trash), checks sender authentication (`dmarc=pass`) and forwards only the amount, UTR and optional checkout reference. No Gmail credentials go to Cloudflare. The separate forwarding filter sends full matching messages to the Worker.
5. Check Executions for a successful install and subsequent pollFamApp runs. The timer requests one run per minute. Delays, quotas, changed alert formats and missing UTRs can prevent a match. Remove the pollFamApp trigger to stop polling.

### Set up the phone-free delivery path

Use a dedicated Cloudflare Email Routing address on your domain. Verify the address in Gmail while it routes to your own inbox. Then point that exact Cloudflare address at paytoadvaita and set the Worker secret FAMAPP_INBOX to that address. Keep global Gmail forwarding disabled. Filter only new mail from no-reply@famapp.in with both subject phrases "You received" and "in your FamX account". Do not apply the filter to existing conversations.

The Worker reads the full forwarded email in memory, including any balance or sender details. It checks the receiving mail server's authentication result, sender, date, subject and UTR. A separate Apps Script trigger searches a 30-minute window for missed messages. Both paths share D1 receipt fingerprints to prevent duplicate matches. The Worker purges orders and fingerprints older than 24 hours on its hourly cleanup.

### Check reliability

GET /api/famapp returns enabled when the polling heartbeat or a processed forwarded alert was seen in the past 15 minutes. The D1 sources table records the last check-in for gmail and forwarded separately. A heartbeat alone cannot verify delivery of a payment alert.

Checkouts last five minutes. A delayed credit is matched against its original message time. When there is no checkout reference, the amount must identify a single recent checkout. An unrelated direct payment of the same amount can still match. Always use the UPI app for the final result. Avoid repeat payments after a debit.

For local tests use npm ci, npm run build, npx wrangler d1 execute DB --local --file schema.sql and npx wrangler dev with dummy FAMAPP_INBOX, GMAIL_KEY and FAMAPP_API_KEY in .dev.vars. Run npm test. Keep production secrets outside source control.
