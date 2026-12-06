import { formatUsd, formatNgn } from '@/lib/pricing'
import { absoluteUrl } from '@/lib/site'

/**
 * Delegate-facing payment email templates.
 *
 * Hand-written inline styles and table layout on purpose: email clients do not
 * run Tailwind, so the app's components cannot be reused here. Light ground
 * rather than the site's dark theme — dark-background email renders badly
 * across clients and in forwarded threads.
 */

/**
 * Escape caller-supplied text before it goes into the HTML body.
 *
 * Delegate names, references and self-reported Paystack receipt references all
 * originate from form input. Unescaped, a name containing `<` or `"` breaks the
 * markup at best, and injects into whatever renders the message at worst — the
 * delegate's own client, plus the archive mailbox that
 * every sent email is bcc'd to and that staff open by hand.
 *
 * Applied at each call site rather than inside row(), because row() also
 * receives markup we build ourselves.
 */
export function esc(value: string | number): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export const GOLD = '#c5a059'
export const INK = '#101415'
export const BODY = '#3f4a4c'
export const MUTED = '#7a8688'
export const BORDER = '#e2e5e6'
export const CANVAS = '#f6f7f7'

export interface RegistrationEmailData {
  name: string
  reference: string
  tierName: string
  delegateCount: number
  grossAmount: number
  discountAmount: number
  discountLabel: string | null
  expectedTotal: number
  /** Naira equivalent locked at registration, when one was quoted. */
  expectedTotalNgn?: number | null
  currency: string
  payUrl: string
  paymentDeadline: Date
  specialRequirements?: string | null
}

function formatDeadline(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'long',
    timeZone: 'Africa/Lagos',
  }).format(date)
}

/**
 * The name to greet someone by, skipping a leading honorific.
 *
 * Taking the first word outright greeted "Dr Patrick Daniels" as "Hello Dr,"
 * and titles are common in this audience — Engr, Capt and Chief turn up as
 * often as Dr. Falls back to the first word when stripping the title would
 * leave nothing to use.
 */
const HONORIFICS = new Set([
  'mr', 'mrs', 'ms', 'miss', 'mx', 'dr', 'prof', 'professor', 'engr', 'eng',
  'engineer', 'capt', 'captain', 'sir', 'chief', 'alhaji', 'alhaja', 'hon',
  'honourable', 'rev', 'reverend', 'pastor', 'mallam', 'barr', 'barrister',
  'arc', 'architect', 'amb', 'ambassador', 'lady', 'madam',
])

export function greetingName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return name
  const head = parts[0].replace(/\.$/, '').toLowerCase()
  if (parts.length > 1 && HONORIFICS.has(head)) return parts[1]
  return parts[0]
}

export function shell(inner: string, desk = 'delegate desk'): string {
  return `<!doctype html>
<html><body style="margin:0;padding:0;background:${CANVAS};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CANVAS};padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid ${BORDER};border-radius:12px;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
<tr><td style="background:${INK};padding:20px 28px;">
  <div style="color:${GOLD};font-size:11px;letter-spacing:2px;text-transform:uppercase;font-weight:700;">NBAC 2027</div>
  <div style="color:#ffffff;font-size:13px;margin-top:4px;">Nigeria Business Aviation Conference &middot; 5&ndash;6 May 2027 &middot; Lagos</div>
</td></tr>
${inner}
<tr><td style="padding:20px 28px;background:${CANVAS};border-top:1px solid ${BORDER};">
  <div style="color:${MUTED};font-size:11px;line-height:1.6;">
    Organised by EAN Aviation Limited &middot; Lagos<br>
    Questions? Reply to this email and our ${desk} will pick it up.
  </div>
</td></tr>
</table>
</td></tr></table>
</body></html>`
}

export function row(label: string, value: string, opts: { strong?: boolean; color?: string } = {}) {
  return `<tr>
    <td style="padding:7px 0;color:${MUTED};font-size:13px;">${label}</td>
    <td style="padding:7px 0;text-align:right;font-size:13px;color:${opts.color || BODY};${opts.strong ? 'font-weight:700;' : ''}">${value}</td>
  </tr>`
}

/**
 * Sent immediately on registration. Carries the reference, the exact figure to
 * type, and the link to our own payment page — never the raw Paystack link, so
 * that a click-through is recorded before the delegate leaves the site.
 */
export function registrationReceivedEmail(data: RegistrationEmailData) {
  const {
    name, reference, tierName, delegateCount, grossAmount,
    discountAmount, discountLabel, expectedTotal, expectedTotalNgn, payUrl, paymentDeadline,
  } = data

  const amountText = formatUsd(expectedTotal)
  const ngnText = expectedTotalNgn ? formatNgn(expectedTotalNgn) : null
  const firstName = greetingName(name)
  const hotelsUrl = absoluteUrl('/hotels')

  const inner = `
<tr><td style="padding:28px 28px 8px;">
  <p style="margin:0 0 14px;color:${BODY};font-size:15px;line-height:1.6;">
    Hello ${esc(firstName)},
  </p>
  <p style="margin:0 0 20px;color:${BODY};font-size:15px;line-height:1.6;">
    Your delegate registration for NBAC 2027 is recorded. One step remains &mdash; payment.
  </p>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${BORDER};border-radius:10px;padding:4px 16px;margin-bottom:22px;">
    ${row('Reference', `<span style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">${esc(reference)}</span>`)}
    ${row('Pass', esc(tierName))}
    ${row('Delegates', esc(delegateCount))}
    ${row('Standard total', formatUsd(grossAmount))}
    ${discountAmount > 0 ? row(esc(discountLabel || 'Discount'), `&minus;${formatUsd(discountAmount)}`, { color: GOLD }) : ''}
  </table>

  <div style="border:2px solid ${GOLD};border-radius:10px;padding:20px;text-align:center;margin-bottom:8px;">
    <div style="color:${MUTED};font-size:11px;text-transform:uppercase;letter-spacing:1.5px;font-weight:700;">Amount to pay</div>
    <div style="color:${INK};font-size:38px;font-weight:800;letter-spacing:-1px;margin:6px 0 2px;">${amountText}</div>
    ${ngnText ? `<div style="color:${BODY};font-size:14px;margin-top:2px;">or <strong>${ngnText}</strong> if paying in naira</div>` : ''}
    <div style="color:${MUTED};font-size:12px;margin-top:6px;">Bank transfer details are on your payment page</div>
  </div>
</td></tr>

<tr><td style="padding:14px 28px 4px;" align="center">
  <a href="${payUrl}" style="display:inline-block;background:${GOLD};color:${INK};text-decoration:none;font-weight:700;font-size:15px;padding:14px 34px;border-radius:8px;">View bank transfer details</a>
  <div style="color:${MUTED};font-size:11px;margin-top:10px;">Or open: <a href="${payUrl}" style="color:${MUTED};">${payUrl}</a></div>
</td></tr>

<tr><td style="padding:22px 28px 4px;">
  <div style="background:#fdf8ef;border-left:3px solid ${GOLD};padding:14px 16px;border-radius:0 6px 6px 0;">
    <div style="color:${INK};font-size:13px;font-weight:700;margin-bottom:6px;">Two things to expect</div>
    <div style="color:${BODY};font-size:13px;line-height:1.65;">
      Payment goes to <strong>Evergreen Apple Nig. Ltd/NBAC</strong>, the organiser's account &mdash; that is expected, not an error.<br><br>
      Use your reference <strong style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">${esc(reference)}</strong> as the transfer narration. It is how we match your payment to your registration.
    </div>
    <div style="color:${MUTED};font-size:12px;line-height:1.6;margin-top:10px;padding-top:10px;border-top:1px solid ${BORDER};">
      <strong style="color:${INK};">We will never email you account details.</strong> If you receive a message changing them, it is not from us &mdash; always take them from your payment page.
    </div>
  </div>
</td></tr>

<tr><td style="padding:20px 28px 28px;">
  <p style="margin:0;color:${MUTED};font-size:12px;line-height:1.6;">
    This price is held until <strong style="color:${BODY};">${formatDeadline(paymentDeadline)}</strong>.
    Your official NBAC confirmation and delegate pass are issued within one business day of payment being confirmed by our finance desk.
  </p>
  <p style="margin:14px 0 0;color:${MUTED};font-size:12px;line-height:1.6;">
    Travelling to Lagos? We have agreed room rates at partner hotels in Ikeja GRA:
    <a href="${hotelsUrl}" style="color:${MUTED};">${hotelsUrl}</a>
  </p>
</td></tr>`

  const text = [
    `Hello ${firstName},`,
    ``,
    `Your delegate registration for NBAC 2027 is recorded. One step remains - payment.`,
    ``,
    `Reference:      ${reference}`,
    `Pass:           ${tierName}`,
    `Delegates:      ${delegateCount}`,
    `Standard total: ${formatUsd(grossAmount)}`,
    ...(discountAmount > 0 ? [`${discountLabel || 'Discount'}: -${formatUsd(discountAmount)}`] : []),
    ``,
    `AMOUNT TO PAY:  ${amountText}`,
    ...(ngnText ? [`                or ${ngnText} if paying in naira`] : []),
    ``,
    `Bank transfer details: ${payUrl}`,
    ``,
    `Two things to expect:`,
    `- Payment goes to Evergreen Apple Nig. Ltd/NBAC, the organiser's account. That is expected.`,
    `- Use your reference ${reference} as the transfer narration. It is how we match your payment.`,
    ``,
    `We will never email you account details. Always take them from your payment page.`,
    ``,
    `This price is held until ${formatDeadline(paymentDeadline)}.`,
    `Your pass is issued within one business day of payment being confirmed.`,
    ``,
    `Travelling to Lagos? We have agreed room rates at partner hotels in Ikeja GRA: ${hotelsUrl}`,
  ].join('\n')

  return {
    subject: `Complete your NBAC 2027 registration — ${amountText} due (${reference})`,
    html: shell(inner),
    text,
  }
}


/**
 * Formats an amount in whichever currency it was actually paid.
 *
 * Delegates can transfer into the naira account or wire dollars, so an
 * acknowledgement that always reads "$" would quote a naira figure with a
 * dollar sign — a difference of three orders of magnitude.
 */
function formatMoney(value: number, currency?: string | null): string {
  return currency === 'NGN' ? formatNgn(value) : formatUsd(value)
}
export interface ClaimEmailData {
  name: string
  reference: string
  amountReported: number
  providerReference?: string | null
  /** 'NGN' when they used the naira account; USD otherwise. */
  currency?: string | null
  payerEmail?: string | null
}

/**
 * Acknowledges a delegate's self-reported payment.
 *
 * Deliberately does NOT say "payment confirmed" — we hold no Paystack API
 * keys, so at this point nobody has verified that money arrived. Wording that
 * implied otherwise would have us confirming payments that may not exist.
 */
export function paymentClaimReceivedEmail(data: ClaimEmailData) {
  const { name, reference, amountReported, providerReference, currency } = data
  const firstName = greetingName(name)

  const inner = `
<tr><td style="padding:28px 28px 8px;">
  <p style="margin:0 0 14px;color:${BODY};font-size:15px;line-height:1.6;">Hello ${esc(firstName)},</p>
  <p style="margin:0 0 20px;color:${BODY};font-size:15px;line-height:1.6;">
    Thank you &mdash; we have received your payment details and passed them to our finance desk for verification.
  </p>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${BORDER};border-radius:10px;padding:4px 16px;margin-bottom:20px;">
    ${row('Reference', `<span style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">${esc(reference)}</span>`)}
    ${row('Amount reported', formatMoney(amountReported, currency), { strong: true })}
    ${providerReference ? row('Your receipt reference', `<span style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">${esc(providerReference)}</span>`) : ''}
  </table>

  <p style="margin:0 0 8px;color:${BODY};font-size:14px;line-height:1.65;">
    <strong>What happens next.</strong> Our finance desk confirms the payment against EAN's records, then your official
    confirmation and delegate pass are issued &mdash; normally within one business day.
  </p>
  <p style="margin:0;color:${MUTED};font-size:12px;line-height:1.6;">
    You do not need to do anything else. If anything does not match, we will contact you on this address.
  </p>
</td></tr>`

  const text = [
    `Hello ${firstName},`,
    ``,
    `Thank you - we have received your payment details and passed them to our finance desk for verification.`,
    ``,
    `Reference:       ${reference}`,
    `Amount reported: ${formatMoney(amountReported, currency)}`,
    ...(providerReference ? [`Your receipt ref: ${providerReference}`] : []),
    ``,
    `What happens next: our finance desk confirms the payment against EAN's records, then your`,
    `official confirmation and delegate pass are issued - normally within one business day.`,
    ``,
    `You do not need to do anything else.`,
  ].join('\n')

  return {
    subject: `Payment details received — verifying now (${reference})`,
    html: shell(inner),
    text,
  }
}

export interface DiscountCodeEmailData {
  name: string
  code: string
  /** Human label from the discount_codes row, e.g. "Early Bird Discount". */
  label: string
  /** e.g. "10%" for a percent code, "$25.00" for a fixed one. */
  valueText: string
  /** Null when the code has no end date. */
  validUntil: Date | null
  /** Deep link that prefills the code on the registration form. */
  registerUrl: string
}

/**
 * Delivers a discount code issued by the stand interest form.
 *
 * Exists because that form previously showed the code on one success screen
 * and nowhere else — close the tab and it was gone, recoverable only by
 * querying the interests table. A lead who loses their code is a lead who
 * either pays full price or does not come back.
 *
 * Values and expiry are passed in from the live discount_codes row rather
 * than hardcoded: the percentages have already drifted out of sync with the
 * database twice, and an email promising 10% after the campaign closed is
 * worse than no email.
 */
export function discountCodeIssuedEmail(data: DiscountCodeEmailData) {
  const { name, code, label, valueText, validUntil, registerUrl } = data
  const firstName = greetingName(name)

  const expiryLine = validUntil
    ? `Valid until ${formatDeadline(validUntil)}`
    : 'No expiry date set'

  // The footer previously asserted an expiry date unconditionally, which
  // contradicted "No expiry date set" sitting directly above it.
  const combineNote = validUntil
    ? 'Codes cannot be combined, and each expires on the date shown above.'
    : 'Codes cannot be combined.'

  const inner = `
<tr><td style="padding:28px 28px 8px;">
  <p style="margin:0 0 14px;color:${BODY};font-size:15px;line-height:1.6;">
    Hello ${esc(firstName)},
  </p>
  <p style="margin:0 0 20px;color:${BODY};font-size:15px;line-height:1.6;">
    Thank you for your interest in NBAC 2027. Here is your discount code &mdash; keep this email,
    you will need the code when you register.
  </p>

  <div style="border:2px dashed ${GOLD};border-radius:10px;padding:20px;text-align:center;margin-bottom:18px;background:#fdf8ef;">
    <div style="color:${MUTED};font-size:11px;text-transform:uppercase;letter-spacing:1.5px;font-weight:700;">${esc(label)}</div>
    <div style="color:${INK};font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:26px;font-weight:800;letter-spacing:2px;margin:8px 0 4px;">${esc(code)}</div>
    <div style="color:${GOLD};font-size:14px;font-weight:700;">${esc(valueText)} off your delegate pass</div>
    <div style="color:${MUTED};font-size:11px;margin-top:6px;">${esc(expiryLine)}</div>
  </div>
</td></tr>

<tr><td style="padding:4px 28px 4px;" align="center">
  <a href="${registerUrl}" style="display:inline-block;background:${GOLD};color:${INK};text-decoration:none;font-weight:700;font-size:15px;padding:14px 34px;border-radius:8px;">Register and apply my code</a>
  <div style="color:${MUTED};font-size:11px;margin-top:10px;">This link fills the code in for you.</div>
</td></tr>

<tr><td style="padding:22px 28px 28px;">
  <p style="margin:0 0 8px;color:${BODY};font-size:14px;line-height:1.65;">
    <strong>Registering your interest does not reserve a pass.</strong> To secure your place you need to
    complete the registration form, where your code is applied and you are given the exact amount to pay.
  </p>
  <p style="margin:0;color:${MUTED};font-size:12px;line-height:1.6;">
    ${esc(combineNote)}
  </p>
</td></tr>`

  const text = [
    `Hello ${firstName},`,
    ``,
    `Thank you for your interest in NBAC 2027. Here is your discount code - keep this email,`,
    `you will need the code when you register.`,
    ``,
    `${label}`,
    `CODE: ${code}`,
    `${valueText} off your delegate pass`,
    expiryLine,
    ``,
    `Register and apply your code: ${registerUrl}`,
    `(this link fills the code in for you)`,
    ``,
    `Registering your interest does not reserve a pass. To secure your place you need to`,
    `complete the registration form, where your code is applied and you are given the exact`,
    `amount to pay.`,
    ``,
    combineNote,
  ].join('\n')

  return {
    subject: `Your NBAC 2027 discount code: ${code} (${valueText} off)`,
    html: shell(inner),
    text,
  }
}

export interface PressAccreditationEmailData {
  name: string
  reference: string
  outlet: string
  mediaTypeLabel: string
}

/**
 * Sent to a journalist the moment their accreditation request is recorded.
 *
 * Deliberately says "under review", not "accredited": requests are vetted in
 * /admin/press before anyone is cleared, and a confirmation that reads like a
 * pass invites people to turn up at the media desk expecting one.
 */
export function pressAccreditationReceivedEmail(data: PressAccreditationEmailData) {
  const { name, reference, outlet, mediaTypeLabel } = data
  const firstName = greetingName(name)

  const inner = `
<tr><td style="padding:28px 28px 8px;">
  <p style="margin:0 0 14px;color:${BODY};font-size:15px;line-height:1.6;">
    Hello ${esc(firstName)},
  </p>
  <p style="margin:0 0 20px;color:${BODY};font-size:15px;line-height:1.6;">
    Thank you for registering for media accreditation at NBAC 2027. Your request has been received
    and is being reviewed. A confirmation will be sent to you once all due procedures have been completed.
  </p>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${BORDER};border-radius:10px;padding:4px 16px;margin-bottom:22px;">
    ${row('Reference', esc(reference), { strong: true, color: INK })}
    ${row('Media outlet', esc(outlet))}
    ${row('Media type', esc(mediaTypeLabel))}
    ${row('Status', 'Under review', { color: GOLD, strong: true })}
  </table>
</td></tr>

<tr><td style="padding:0 28px 28px;">
  <p style="margin:0 0 8px;color:${INK};font-size:14px;font-weight:700;">What happens next</p>
  <p style="margin:0 0 6px;color:${BODY};font-size:14px;line-height:1.65;">
    1. Our media team reviews your request and the outlet you represent.
  </p>
  <p style="margin:0 0 14px;color:${BODY};font-size:14px;line-height:1.65;">
    2. Once all due procedures have been completed, your confirmation will be sent to this email address.
  </p>
  <p style="margin:0;color:${MUTED};font-size:12px;line-height:1.6;">
    <strong>This email is not a press pass.</strong> Please quote your reference in any correspondence.
  </p>
</td></tr>`

  const text = [
    `Hello ${firstName},`,
    ``,
    `Thank you for registering for media accreditation at NBAC 2027. Your request has been`,
    `received and is being reviewed. A confirmation will be sent to you once all due`,
    `procedures have been completed.`,
    ``,
    `Reference: ${reference}`,
    `Media outlet: ${outlet}`,
    `Media type: ${mediaTypeLabel}`,
    `Status: Under review`,
    ``,
    `WHAT HAPPENS NEXT`,
    `1. Our media team reviews your request and the outlet you represent.`,
    `2. Once all due procedures have been completed, your confirmation will be sent to`,
    `   this email address.`,
    ``,
    `This email is not a press pass. Please quote your reference in any correspondence.`,
  ].join('\n')

  return {
    subject: `NBAC 2027 media accreditation request received [${reference}]`,
    html: shell(inner, 'media desk'),
    text,
  }
}

export interface PressDecisionEmailData {
  name: string
  reference: string
  outlet: string
  mediaTypeLabel: string
  /**
   * Free text from the reviewing admin — badge collection details for an
   * approval, a reason for a decline. Event logistics are deliberately not
   * hardcoded here, so this is where they go when there are any to give.
   */
  note?: string | null
}

function noteBlock(note?: string | null): { html: string; text: string[] } {
  const trimmed = note?.trim()
  if (!trimmed) return { html: '', text: [] }
  return {
    html: `
  <div style="border-left:3px solid ${GOLD};background:#fdf8ef;padding:12px 16px;margin:0 0 20px;border-radius:0 8px 8px 0;">
    <div style="color:${MUTED};font-size:11px;text-transform:uppercase;letter-spacing:1.5px;font-weight:700;margin-bottom:6px;">Message from the media team</div>
    <div style="color:${BODY};font-size:14px;line-height:1.65;white-space:pre-wrap;">${esc(trimmed)}</div>
  </div>`,
    text: [`MESSAGE FROM THE MEDIA TEAM`, trimmed, ``],
  }
}

/** Sent when an admin approves a request in /admin/press. */
export function pressAccreditationApprovedEmail(data: PressDecisionEmailData) {
  const { name, reference, outlet, mediaTypeLabel, note } = data
  const firstName = greetingName(name)
  const message = noteBlock(note)

  const inner = `
<tr><td style="padding:28px 28px 8px;">
  <p style="margin:0 0 14px;color:${BODY};font-size:15px;line-height:1.6;">
    Hello ${esc(firstName)},
  </p>
  <p style="margin:0 0 20px;color:${BODY};font-size:15px;line-height:1.6;">
    Good news &mdash; your media accreditation for NBAC 2027 has been <strong style="color:${INK};">approved</strong>.
    We look forward to welcoming you to Lagos.
  </p>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${BORDER};border-radius:10px;padding:4px 16px;margin-bottom:22px;">
    ${row('Reference', esc(reference), { strong: true, color: INK })}
    ${row('Media outlet', esc(outlet))}
    ${row('Media type', esc(mediaTypeLabel))}
    ${row('Status', 'Approved', { color: '#1f8a5b', strong: true })}
  </table>
  ${message.html}
</td></tr>

<tr><td style="padding:0 28px 28px;">
  <p style="margin:0;color:${BODY};font-size:14px;line-height:1.65;">
    Please keep this email and quote your reference when you arrive. If anything in your
    details has changed, reply to this email before the event.
  </p>
</td></tr>`

  const text = [
    `Hello ${firstName},`,
    ``,
    `Good news - your media accreditation for NBAC 2027 has been approved.`,
    `We look forward to welcoming you to Lagos.`,
    ``,
    `Reference: ${reference}`,
    `Media outlet: ${outlet}`,
    `Media type: ${mediaTypeLabel}`,
    `Status: Approved`,
    ``,
    ...message.text,
    `Please keep this email and quote your reference when you arrive. If anything in your`,
    `details has changed, reply to this email before the event.`,
  ].join('\n')

  return {
    subject: `Your NBAC 2027 media accreditation is approved [${reference}]`,
    html: shell(inner, 'media desk'),
    text,
  }
}

/** Sent when an admin declines a request in /admin/press. */
export function pressAccreditationDeclinedEmail(data: PressDecisionEmailData) {
  const { name, reference, outlet, note } = data
  const firstName = greetingName(name)
  const message = noteBlock(note)

  const inner = `
<tr><td style="padding:28px 28px 28px;">
  <p style="margin:0 0 14px;color:${BODY};font-size:15px;line-height:1.6;">
    Hello ${esc(firstName)},
  </p>
  <p style="margin:0 0 14px;color:${BODY};font-size:15px;line-height:1.6;">
    Thank you for requesting media accreditation for NBAC 2027 on behalf of ${esc(outlet)}
    (reference ${esc(reference)}).
  </p>
  <p style="margin:0 0 20px;color:${BODY};font-size:15px;line-height:1.6;">
    After review, we are unable to approve your request on this occasion.
  </p>
  ${message.html}
  <p style="margin:0;color:${MUTED};font-size:13px;line-height:1.6;">
    If you believe this decision was made in error, or you can share further details of your
    credentials, please reply to this email.
  </p>
</td></tr>`

  const text = [
    `Hello ${firstName},`,
    ``,
    `Thank you for requesting media accreditation for NBAC 2027 on behalf of ${outlet}`,
    `(reference ${reference}).`,
    ``,
    `After review, we are unable to approve your request on this occasion.`,
    ``,
    ...message.text,
    `If you believe this decision was made in error, or you can share further details of your`,
    `credentials, please reply to this email.`,
  ].join('\n')

  return {
    subject: `Update on your NBAC 2027 media accreditation request [${reference}]`,
    html: shell(inner, 'media desk'),
    text,
  }
}
