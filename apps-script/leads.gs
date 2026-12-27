/**
 * DataPilot – website leads + AI auto-reply + WhatsApp (Zernio)
 * ------------------------------------------------------------------
 * What it does
 *  1. Website form submitted  -> lead saved in Google Sheet
 *  2. Claude writes a short, personalised reply for that lead
 *  3. Reply sent to the lead by email (if they gave one) and on WhatsApp (Zernio template)
 *  4. You (Suraj) get an alert by email and on WhatsApp with the lead details + the AI reply
 *  5. When anyone messages your WhatsApp business number, AI replies automatically
 *     (Zernio "message.received" webhook)
 *
 * Setup (one time)
 *  1. Google Sheet named "DataPilot Leads" > Extensions > Apps Script > paste this file.
 *  2. Project Settings > Script properties > add:
 *       ANTHROPIC_API_KEY   your Claude API key (console.anthropic.com)
 *       ZERNIO_API_KEY      your Zernio API key (sk_...)
 *       ZERNIO_ACCOUNT_ID   your WhatsApp accountId from Zernio
 *       OWNER_WHATSAPP      your own number, e.g. +917433866286
 *       WEBHOOK_SECRET      any long random text, e.g. dp_7f3k29xq81
 *     Optional:
 *       LEAD_TEMPLATE       approved template for leads   (default: lead_reply)
 *       OWNER_TEMPLATE      approved template for alerts  (default: new_lead_alert)
 *       TEMPLATE_LANG       template language code        (default: en)
 *  3. In Zernio, create + get approved two WhatsApp templates (body text):
 *       lead_reply:      Hi {{1}}, thank you for contacting DataPilot. {{2}} – Suraj Singh, DataPilot
 *       new_lead_alert:  New website lead: {{1}}, {{2}}. Need: {{3}}. AI reply sent: {{4}}
 *  4. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Copy the /exec URL.
 *  5. Website: set const LEADS_URL = '<exec URL>'
 *  6. Zernio webhook (message.received) URL:  <exec URL>?key=<WEBHOOK_SECRET>
 *  7. Run testSetup() once from the editor: it sends a test lead through the whole flow.
 */

const NOTIFY_EMAIL = 'surajsingh511921@gmail.com';
const CLAUDE_MODEL = 'claude-haiku-5-5';
const BUSINESS = 'DataPilot, Thane: report automation, MIS dashboards, custom CRMs, websites, WhatsApp follow-up and AI automation. ' +
  'Automations start from Rs 3,000; CRMs and custom software are priced on quote; monthly care subscription Rs 20,000 per month, or from Rs 14,600 per month on longer plans. ' +
  'We build a free working demo first and the client pays only after seeing it work. Founder: Suraj Singh, +91 74338 66286.';

function prop_(k, d) { return PropertiesService.getScriptProperties().getProperty(k) || d || ''; }
function clean_(v, n) { return String(v || '').slice(0, n || 500).replace(/^[=+\-@]/, "'$&"); }
function oneLine_(v, n) { return String(v || '').replace(/\s+/g, ' ').trim().slice(0, n || 900); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function doPost(e) {
  let d = {};
  try { d = JSON.parse(e.postData.contents); } catch (err) {}
  // Zernio webhook (incoming WhatsApp message)
  if (d && d.event) {
    if ((e.parameter || {}).key !== prop_('WEBHOOK_SECRET') || !prop_('WEBHOOK_SECRET')) return json_({ ok: false, error: 'forbidden' });
    return json_(handleIncoming_(d));
  }
  // Website form
  if (d.website) return json_({ ok: true }); // honeypot: bot
  return json_(handleLead_(d));
}

/* ---------------- Website lead ---------------- */
function handleLead_(d) {
  const lead = {
    name: clean_(d.name, 60), phone: clean_(d.phone, 20), email: clean_(d.email, 100),
    company: clean_(d.company, 80), need: clean_(d.need, 80), details: clean_(d.details, 500), page: clean_(d.page, 120)
  };
  const sheet = sheet_('Leads', ['Date', 'Name', 'Phone', 'Email', 'Company', 'Need', 'Details', 'Page', 'AI reply', 'Email sent', 'WhatsApp sent', 'Status']);
  const reply = aiReplyForLead_(lead);
  const emailSent = lead.email ? sendLeadEmail_(lead, reply) : 'no email';
  const waSent = lead.phone ? sendTemplate_(toE164_(lead.phone), prop_('LEAD_TEMPLATE', 'lead_reply'), [firstName_(lead.name), oneLine_(reply, 700)]) : 'no phone';
  sheet.appendRow([new Date(), lead.name, lead.phone, lead.email, lead.company, lead.need, lead.details, lead.page, reply, emailSent, waSent, 'New']);
  notifyOwner_(lead, reply, emailSent, waSent);
  return { ok: true, reply: reply };
}

function aiReplyForLead_(lead) {
  const prompt = 'A potential client filled the enquiry form on our website.\n' +
    'Name: ' + lead.name + '\nCompany: ' + (lead.company || '-') + '\nService: ' + lead.need + '\nTheir message: ' + lead.details + '\n\n' +
    'Write a warm, professional reply of 2-3 short sentences (under 70 words) from Suraj at DataPilot. Do NOT start with a greeting or their name (the message already begins with "Hi <name>"). Thank them, ' +
    'show you understood their need, and say we will share a free working demo and call them within 24 hours. ' +
    'Do not quote a price unless it is in the business facts. Plain text only, no greeting line breaks, no signature.';
  return claude_(prompt) || ('Thank you for your enquiry about ' + (lead.need || 'automation') + '. We will call you within 24 hours to understand your needs and share a free working demo.');
}

function sendLeadEmail_(lead, reply) {
  try {
    MailApp.sendEmail({
      to: lead.email, replyTo: NOTIFY_EMAIL, name: 'Suraj Singh, DataPilot',
      subject: 'Thank you for contacting DataPilot',
      body: 'Hi ' + firstName_(lead.name) + ',\n\n' + reply + '\n\nWarm regards,\nSuraj Singh\nDataPilot · +91 74338 66286\nhttps://suraj944.github.io/mis-automation-website/'
    });
    return 'yes';
  } catch (err) { return 'error: ' + err; }
}

function notifyOwner_(lead, reply, emailSent, waSent) {
  try {
    MailApp.sendEmail(NOTIFY_EMAIL, 'New website lead: ' + lead.name + ' (' + lead.need + ')',
      'Name: ' + lead.name + '\nPhone: ' + lead.phone + '\nEmail: ' + (lead.email || '-') + '\nCompany: ' + (lead.company || '-') +
      '\nNeed: ' + lead.need + '\nDetails: ' + lead.details + '\nPage: ' + lead.page +
      '\n\nAI reply sent to the lead:\n' + reply + '\n\nEmail to lead: ' + emailSent + '\nWhatsApp to lead: ' + waSent);
  } catch (err) {}
  const owner = prop_('OWNER_WHATSAPP');
  if (owner) sendTemplate_(owner, prop_('OWNER_TEMPLATE', 'new_lead_alert'),
    [oneLine_(lead.name, 60), oneLine_(lead.phone, 20), oneLine_(lead.need, 80), oneLine_(reply, 500)]);
}

/* ---------------- Incoming WhatsApp message (Zernio webhook) ---------------- */
function handleIncoming_(p) {
  const log = sheet_('WhatsApp log', ['Date', 'Event', 'From', 'Message', 'AI reply', 'Sent', 'Raw']);
  if (p.event !== 'message.received') { log.appendRow([new Date(), p.event, '', '', '', 'ignored', JSON.stringify(p).slice(0, 2000)]); return { ok: true }; }
  const data = p.data || {}, obj = data.object || {}, conv = data.conversation || {};
  if (data.metadata && data.metadata.standby) return { ok: true };
  const text = pickText_(obj);
  const conversationId = conv.id || conv._id || obj.conversationId || data.conversationId || '';
  const from = conv.participantName || conv.participantId || obj.from || '';
  if (!text || !conversationId) { log.appendRow([new Date(), p.event, from, text, '', 'skipped: missing text/conversation', JSON.stringify(p).slice(0, 2000)]); return { ok: true }; }
  const reply = claude_('A customer sent this WhatsApp message to our business number:\n"' + text + '"\n\n' +
    'Reply as DataPilot in 1-3 short, friendly, professional sentences (under 60 words). Answer using only the business facts. ' +
    'If you are unsure or they want pricing details, a demo or a call, say Suraj will call them shortly. Reply in the same language they used. Plain text only.');
  const sent = reply ? sendText_(conversationId, reply) : 'no AI reply';
  log.appendRow([new Date(), p.event, from, text, reply, sent, JSON.stringify(p).slice(0, 2000)]);
  try { MailApp.sendEmail(NOTIFY_EMAIL, 'WhatsApp message from ' + from, 'Message: ' + text + '\n\nAI reply: ' + reply + '\nSent: ' + sent); } catch (err) {}
  return { ok: true };
}

function pickText_(o) {
  const c = [o.text, o.message, o.body, o.content, o.text && o.text.body, o.content && o.content.text];
  for (const v of c) if (typeof v === 'string' && v.trim()) return v.trim().slice(0, 1000);
  return '';
}

/* ---------------- Claude ---------------- */
function claude_(userPrompt) {
  const key = prop_('ANTHROPIC_API_KEY');
  if (!key) return '';
  try {
    const r = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      payload: JSON.stringify({ model: CLAUDE_MODEL, max_tokens: 300, system: 'You write replies for a small Indian automation business. Business facts: ' + BUSINESS, messages: [{ role: 'user', content: userPrompt }] })
    });
    if (r.getResponseCode() !== 200) { console.error('Claude ' + r.getResponseCode() + ': ' + r.getContentText()); return ''; }
    const out = JSON.parse(r.getContentText());
    return (out.content || []).filter(b => b.type === 'text').map(b => b.text).join(' ').trim();
  } catch (err) { console.error(err); return ''; }
}

/* ---------------- Zernio WhatsApp ---------------- */
function zernio_(body) {
  const key = prop_('ZERNIO_API_KEY');
  if (!key) return 'zernio not set up';
  try {
    const r = UrlFetchApp.fetch('https://api.zernio.com/v2/messages', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + key, 'Idempotency-Key': Utilities.getUuid() },
      payload: JSON.stringify(body)
    });
    const code = r.getResponseCode();
    return code >= 200 && code < 300 ? 'yes' : 'error ' + code + ': ' + r.getContentText().slice(0, 200);
  } catch (err) { return 'error: ' + err; }
}
function sendTemplate_(to, name, params) {
  const acc = prop_('ZERNIO_ACCOUNT_ID');
  if (!acc) return 'zernio not set up';
  return zernio_({ accountId: acc, to: to, template: { name: name, language: prop_('TEMPLATE_LANG', 'en'),
    components: [{ type: 'body', parameters: params.map(t => ({ type: 'text', text: String(t || '-') })) }] } });
}
function sendText_(conversationId, message) { return zernio_({ conversationId: conversationId, message: message }); }

/* ---------------- Helpers ---------------- */
function sheet_(name, header) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sh.getLastRow() === 0) sh.appendRow(header);
  return sh;
}
function firstName_(n) { return String(n || '').trim().split(/\s+/)[0] || 'there'; }
function toE164_(p) {
  let d = String(p || '').replace(/\D/g, '');
  if (d.length === 10) d = '91' + d;
  if (d.length === 12 && d.indexOf('91') === 0) return '+' + d;
  return String(p).trim().charAt(0) === '+' ? String(p).trim() : '+' + d;
}

/** Run once from the editor after setup: sends a test lead through the full flow to your own email and WhatsApp. */
function testSetup() {
  const res = handleLead_({ name: 'Test Lead', phone: prop_('OWNER_WHATSAPP', '+917433866286'), email: NOTIFY_EMAIL, company: 'Test Company',
    need: 'Report automation / MIS', details: 'We make a daily sales report in Excel for 5 branches and want it automated.', page: 'testSetup' });
  console.log(JSON.stringify(res));
}
