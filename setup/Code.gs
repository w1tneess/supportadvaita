// Bound to a private Google Apps Script project. Enable the advanced Gmail service.
const endpoint = 'https://support.advaitachandra.in/api/alerts/gmail'

function deliver(key, text, at) {
  const response = UrlFetchApp.fetch(endpoint, {
    method: 'post', contentType: 'text/plain', payload: text, followRedirects: false,
    headers: { Authorization: 'Bearer ' + key, 'X-Received-At': String(at || Date.now()) }, muteHttpExceptions: true,
  })
  if (response.getResponseCode() !== 200 || !response.getContentText().trim().startsWith('{')) {
    throw new Error('Alert endpoint unavailable. Check the URL and private key.')
  }
}

function pollFamApp() {
  const props = PropertiesService.getScriptProperties()
  const key = props.getProperty('GMAIL_KEY')
  if (!key) throw new Error('Set GMAIL_KEY in Script Properties.')
  const start = Number(props.getProperty('STARTED'))
  if (!start) throw new Error('Run install first.')
  const after = Math.floor(Math.max(start, Date.now() - 1800000) / 1000)
  const list = Gmail.Users.Messages.list('me', {
    q: 'from:no-reply@famapp.in subject:"You received" after:' + after + ' in:anywhere -in:trash',
    includeSpamTrash: true,
    maxResults: 25,
  })
  for (const item of list.messages || []) {
    const cache = CacheService.getScriptCache()
    if (cache.get(item.id)) continue
    const mail = Gmail.Users.Messages.get('me', item.id, { format: 'full' })
    if (Number(mail.internalDate) < after * 1000) continue
    const header = name => (mail.payload.headers.find(h => h.name.toLowerCase() === name) || {}).value || ''
    if (!/^(?:[^<>]*<no-reply@famapp\.in>|no-reply@famapp\.in)$/i.test(header('from').trim())) continue
    if (!/^mx\.google\.com;[\s\S]*?\bdmarc=pass\b[^;]*\bheader\.from=famapp\.in(?:\s|;|$)/i.test(header('authentication-results'))) continue
    const amount = header('subject').match(/^You received ₹([\d,]+(?:\.0{1,2})?) in your FamX account\s*$/i)
    function content(part) {
      if (part.filename) return ''
      if (part.parts) return part.parts.map(content).join(' ')
      if (!/^text\/(plain|html)$/.test(part.mimeType) || !part.body?.data) return ''
      return Utilities.newBlob(Utilities.base64DecodeWebSafe(part.body.data)).getDataAsString()
        .replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ')
    }
    const body = content(mail.payload) || mail.snippet || ''
    const utr = body.match(/\bUTR\s*:?\s*(\d{12})\b/i)
    if (!amount || !utr) continue
    const ref = body.match(/\bFAM_[A-F0-9]{8}\b/i)
    deliver(key, 'Received INR ' + amount[1] + ' UTR ' + utr[1] + (ref ? ' ' + ref[0] : ''), Number(mail.internalDate))
    cache.put(item.id, 'sent', 2100)
  }
  deliver(key, 'heartbeat')
}

function install() {
  const props = PropertiesService.getScriptProperties()
  if (!props.getProperty('STARTED')) props.setProperty('STARTED', String(Date.now()))
  pollFamApp()
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'pollFamApp')) {
    ScriptApp.newTrigger('pollFamApp').timeBased().everyMinutes(1).create()
  }
}
