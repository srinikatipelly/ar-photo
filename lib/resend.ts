import { Resend } from 'resend'
import { adminEmails } from '@/lib/admin'
import { brand } from '@/lib/site-content'

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null

const fromName  = () => process.env.EMAIL_FROM_NAME    ?? 'The Golden Frame'
const fromEmail = () => process.env.EMAIL_FROM_ADDRESS ?? 'hello@thegoldenframe.co'
const appUrl    = () => process.env.NEXT_PUBLIC_APP_URL ?? 'https://thegoldenframe.co'

// ── Customer: order confirmation (no QR) ────────────────────────────────────
export async function sendCustomerConfirmationEmail({
  to, name, frameId, isDigital = false, magnets, needsVideo = false,
}: { to: string; name: string; frameId: string; isDigital?: boolean; magnets?: { packName: string }; needsVideo?: boolean }) {
  if (!resend) return

  const shortOrder = frameId.slice(-8).toUpperCase()

  const introLine = magnets
    ? `Hi ${name || 'there'}, thank you for your order of ${magnets.packName}. Our team will make your custom AR magnets and have them on their way to you within 2-3 business days.`
    : isDigital
    ? `Hi ${name || 'there'}, thank you for your order. This is a Digital AR Only order - no physical frame will be sent. Within 1-2 business days we’ll email your photo with the QR code attached, ready for you to print and frame yourself.`
    : `Hi ${name || 'there'}, thank you for your order. Our team will handcraft your personalised AR photo frame and have it on its way to you within 2-3 business days.`

  const nextStepsRows = magnets
    ? `
              <p style="margin:0 0 8px;font-size:13px;color:#52525b;">
                <strong style="color:#18181b;">1-2 business days</strong> - We print and make your magnets
              </p>
              <p style="margin:0 0 8px;font-size:13px;color:#52525b;">
                <strong style="color:#18181b;">2-3 business days</strong> - Your magnets are carefully packaged and shipped
              </p>
              <p style="margin:0;font-size:13px;color:#52525b;">
                <strong style="color:#18181b;">When they arrive</strong> - Scan the QR code at the bottom of any magnet with your phone camera and watch that magnet's video come alive!
              </p>`
    : isDigital
    ? `
              <p style="margin:0 0 8px;font-size:13px;color:#52525b;">
                <strong style="color:#18181b;">Within 1-2 business days</strong> - We email your photo with the QR code attached, ready to print
              </p>
              <p style="margin:0 0 8px;font-size:13px;color:#52525b;">
                <strong style="color:#18181b;">Print &amp; frame it</strong> - Print the photo at home or a print shop, then frame it however you like. Keep the QR code visible so it can be scanned.
              </p>
              <p style="margin:0;font-size:13px;color:#52525b;">
                <strong style="color:#18181b;">Scan &amp; relive</strong> - Point any phone camera at the QR code and watch your video come alive!
              </p>`
    : `
              <p style="margin:0 0 8px;font-size:13px;color:#52525b;">
                <strong style="color:#18181b;">1-2 business days</strong> - We craft your personalised frame
              </p>
              <p style="margin:0 0 8px;font-size:13px;color:#52525b;">
                <strong style="color:#18181b;">2-3 business days</strong> - Your frame is carefully packaged and shipped
              </p>
              <p style="margin:0;font-size:13px;color:#52525b;">
                <strong style="color:#18181b;">When it arrives</strong> - Scan the QR code on the back with your phone camera and watch your video come alive!
              </p>`

  const { error } = await resend.emails.send({
    from: `${fromName()} <${fromEmail()}>`,
    to,
    subject: `We've received your order! (#${shortOrder})`,
    html: `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 16px;">
    <tr><td align="center">
      <table width="100%" style="max-width:520px;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.08);">

        <tr><td style="background:#18181b;padding:28px 36px;">
          <p style="margin:0;color:#ffffff;font-size:18px;font-weight:600;letter-spacing:-0.3px;">The Golden Frame</p>
        </td></tr>

        <tr><td style="padding:36px 36px 0;">
          <h1 style="margin:0 0 8px;font-size:24px;font-weight:600;color:#18181b;letter-spacing:-0.4px;">
            Order received! 🎉
          </h1>
          <p style="margin:0 0 24px;font-size:16px;color:#71717a;line-height:1.6;">
            ${introLine}
          </p>
          ${needsVideo ? `<p style="margin:0 0 24px;font-size:14px;color:#52525b;line-height:1.6;">You didn’t add a video, so we’ll make one from your photos, free. To send us more photos, or your own video, just reply to this email.</p>` : ''}

          <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e4e4e7;border-radius:12px;padding:20px 24px;margin:0 0 24px;">
            <tr><td>
              <p style="margin:0 0 12px;font-size:14px;font-weight:600;color:#18181b;">What happens next</p>${nextStepsRows}
            </td></tr>
          </table>

          <table width="100%" cellpadding="0" cellspacing="0" style="background:#fefce8;border:1px solid #fde68a;border-radius:12px;padding:16px 24px;margin:0 0 24px;">
            <tr><td>
              <p style="margin:0;font-size:13px;color:#92400e;">
                <strong>Order reference: #${shortOrder}</strong><br />
                Keep this for your records. If you have any questions, reply to this email.
              </p>
            </td></tr>
          </table>
        </td></tr>

        <tr><td style="padding:24px 36px 32px;border-top:1px solid #f4f4f5;">
          <p style="margin:0;font-size:12px;color:#a1a1aa;">
            Questions? Reply to this email and we'll help.<br />
            © ${new Date().getFullYear()} The Golden Frame
          </p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`,
  })

  // Resend returns { error } instead of throwing on API failures (unverified
  // sending domain, bad key, rate limit). Surface it so the caller can log it
  // instead of the send failing silently.
  if (error) throw new Error(`Resend customer email failed: ${error.name} - ${error.message}`)
}

// ── Admin: new order notification with QR ────────────────────────────────────
export async function sendAdminOrderNotification({
  frameId, customerName, customerEmail, mobile, deliveryAddress, photoUrl, videoUrl, qrDataUrl,
  isDigital = false, magnets,
}: {
  frameId: string
  customerName: string
  customerEmail: string
  mobile: string
  deliveryAddress: string
  photoUrl: string
  videoUrl: string
  qrDataUrl: string
  isDigital?: boolean
  /** AR fridge magnets: every pair's files, in magnet order (one QR covers them all). */
  magnets?: { packName: string; items: { photoUrl: string; videoUrl: string }[] }
}) {
  const adminEmail = process.env.ADMIN_EMAIL
  if (!resend || !adminEmail) return

  const base64Data = qrDataUrl.replace(/^data:image\/png;base64,/, '')
  const buffer     = Buffer.from(base64Data, 'base64')
  const shortOrder = frameId.slice(-8).toUpperCase()
  const orderType  = magnets
    ? `AR FRIDGE MAGNETS - ${magnets.packName} (ship physical magnets)`
    : isDigital ? 'DIGITAL AR ONLY (no frame to ship)' : 'AR Photo Frame (ship physical frame)'
  const filesRows = magnets
    ? magnets.items
        .map(
          (it, i) => `
              <p style="margin:0 0 8px;font-size:13px;color:#1e40af;">
                <strong style="color:#18181b;">Magnet ${i + 1}:</strong>&nbsp;
                <a href="${it.photoUrl}" style="color:#1d4ed8;word-break:break-all;">photo</a> &middot;
                ${it.videoUrl ? `<a href="${it.videoUrl}" style="color:#1d4ed8;word-break:break-all;">video</a>` : '<strong style="color:#b91c1c;">NO VIDEO - make one</strong>'}
              </p>`,
        )
        .join('')
    : `
              <p style="margin:0 0 8px;font-size:13px;color:#1e40af;">
                <strong style="color:#18181b;">Photo:</strong>&nbsp;
                <a href="${photoUrl}" style="color:#1d4ed8;word-break:break-all;">${photoUrl}</a>
              </p>
              <p style="margin:0;font-size:13px;color:#1e40af;">
                <strong style="color:#18181b;">Video:</strong>&nbsp;
                ${videoUrl ? `<a href="${videoUrl}" style="color:#1d4ed8;word-break:break-all;">${videoUrl}</a>` : '<strong style="color:#b91c1c;">NO VIDEO - make one from the photo, then run scripts/attach-video.ts</strong>'}
              </p>`

  const { error } = await resend.emails.send({
    from: `${fromName()} <${fromEmail()}>`,
    to: adminEmail,
    subject: `New ${magnets ? 'MAGNETS' : isDigital ? 'DIGITAL' : 'frame'} order #${shortOrder} - ${customerName || customerEmail}`,
    html: `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 16px;">
    <tr><td align="center">
      <table width="100%" style="max-width:560px;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.08);">

        <tr><td style="background:#18181b;padding:28px 36px;">
          <p style="margin:0;color:#f59e0b;font-size:13px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;">Admin - New Order</p>
          <p style="margin:4px 0 0;color:#ffffff;font-size:20px;font-weight:600;">Order #${shortOrder}</p>
        </td></tr>

        <tr><td style="padding:32px 36px 0;">

          <!-- Order type -->
          <table width="100%" cellpadding="0" cellspacing="0" style="background:${isDigital ? '#fef3c7' : '#dcfce7'};border:1px solid ${isDigital ? '#fcd34d' : '#86efac'};border-radius:12px;padding:14px 24px;margin:0 0 24px;">
            <tr><td>
              <p style="margin:0;font-size:14px;font-weight:700;color:#18181b;">Order type: ${orderType}</p>
            </td></tr>
          </table>

          <!-- Customer details -->
          <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9f9f9;border-radius:12px;padding:20px 24px;margin:0 0 24px;">
            <tr><td>
              <p style="margin:0 0 12px;font-size:14px;font-weight:600;color:#18181b;">Customer details</p>
              <p style="margin:0 0 6px;font-size:13px;color:#52525b;"><strong style="color:#18181b;">Name:</strong> ${customerName || '-'}</p>
              <p style="margin:0 0 6px;font-size:13px;color:#52525b;"><strong style="color:#18181b;">Email:</strong> ${customerEmail}</p>
              <p style="margin:0 0 6px;font-size:13px;color:#52525b;"><strong style="color:#18181b;">Mobile:</strong> ${mobile || '-'}</p>
              <p style="margin:0 0 6px;font-size:13px;color:#52525b;"><strong style="color:#18181b;">Delivery Address:</strong> ${deliveryAddress || '-'}</p>
              <p style="margin:0;font-size:13px;color:#52525b;"><strong style="color:#18181b;">Frame ID:</strong> ${frameId}</p>
            </td></tr>
          </table>

          <!-- Files -->
          <table width="100%" cellpadding="0" cellspacing="0" style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:20px 24px;margin:0 0 24px;">
            <tr><td>
              <p style="margin:0 0 12px;font-size:14px;font-weight:600;color:#18181b;">Customer files</p>${filesRows}
            </td></tr>
          </table>

          <!-- QR code -->
          <p style="margin:0 0 12px;font-size:14px;font-weight:600;color:#18181b;">${magnets ? 'QR Code - print at the bottom of every magnet (one QR plays whichever magnet is scanned)' : 'QR Code - print and stick to the back of the frame'}</p>
          <div style="text-align:center;margin:0 0 24px;">
            <img src="cid:qrcode" alt="QR Code"
              style="width:200px;height:200px;border-radius:12px;border:1px solid #e4e4e7;" />
          </div>

          <!-- No raw AR link. The QR above is the way in: a bare URL invites
               forwarding the experience around, and it reads as a technical
               detail in what should be a keepsake email. -->
        </td></tr>

        <tr><td style="padding:24px 36px 32px;border-top:1px solid #f4f4f5;">
          <p style="margin:0;font-size:12px;color:#a1a1aa;">The Golden Frame - Admin Notification</p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`,
    // inlineContentId makes the QR render inline via <img src="cid:qrcode">
    // (above), and it's still downloadable as an attachment. Album QR generation
    // can fail non-fatally (qrDataUrl ''), so don't attach an empty file then.
    attachments: buffer.length
      ? [{ filename: `qr-${frameId}.png`, content: buffer, inlineContentId: 'qrcode' }]
      : [],
  })

  if (error) throw new Error(`Resend admin email failed: ${error.name} - ${error.message}`)
}

// ── Contact: enquiry from the website contact form ──────────────────────────
export async function sendContactEnquiry({
  name, email, phone, message,
}: { name: string; email: string; phone?: string; message: string }) {
  if (!resend) throw new Error('Email service is not configured.')

  // Send to the business inbox; fall back to the sending address if ADMIN_EMAIL isn't set.
  const to = process.env.ADMIN_EMAIL ?? fromEmail()

  const { error } = await resend.emails.send({
    from: `${fromName()} <${fromEmail()}>`,
    to,
    // Replies go straight back to the customer.
    replyTo: email,
    subject: `New enquiry from ${name || email}`,
    html: `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 16px;">
    <tr><td align="center">
      <table width="100%" style="max-width:520px;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.08);">

        <tr><td style="background:#0F3535;padding:28px 36px;">
          <p style="margin:0;color:#C9A24B;font-size:13px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;">The Golden Frame - New enquiry</p>
        </td></tr>

        <tr><td style="padding:32px 36px 0;">
          <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9f9f9;border-radius:12px;padding:20px 24px;margin:0 0 24px;">
            <tr><td>
              <p style="margin:0 0 6px;font-size:13px;color:#52525b;"><strong style="color:#18181b;">Name:</strong> ${escapeHtml(name) || '-'}</p>
              <p style="margin:0 0 6px;font-size:13px;color:#52525b;"><strong style="color:#18181b;">Email:</strong> ${escapeHtml(email)}</p>
              <p style="margin:0;font-size:13px;color:#52525b;"><strong style="color:#18181b;">Phone:</strong> ${escapeHtml(phone || '') || '-'}</p>
            </td></tr>
          </table>

          <p style="margin:0 0 8px;font-size:14px;font-weight:600;color:#18181b;">Message</p>
          <p style="margin:0 0 28px;font-size:14px;color:#3f3f46;line-height:1.6;white-space:pre-wrap;">${escapeHtml(message)}</p>
        </td></tr>

        <tr><td style="padding:20px 36px 32px;border-top:1px solid #f4f4f5;">
          <p style="margin:0;font-size:12px;color:#a1a1aa;">Reply to this email to respond to ${escapeHtml(name) || 'the customer'} directly.</p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`,
  })

  if (error) throw new Error(`Resend contact email failed: ${error.name} - ${error.message}`)
}

// ── Admin: new partner application ──────────────────────────────────────────
export async function sendPartnerRequestAdminEmail({
  requestId, token, name, email, mobile, city, company, message,
}: { requestId: string; token: string; name: string; email: string; mobile?: string; city?: string; company?: string; message?: string }) {
  const adminEmail = process.env.ADMIN_EMAIL
  if (!resend || !adminEmail) return

  // Token-protected review page — approve/reject without signing in.
  const reviewUrl = `${appUrl()}/partner-review/${requestId}?token=${token}`
  const { error } = await resend.emails.send({
    from: `${fromName()} <${fromEmail()}>`,
    to: adminEmail,
    replyTo: email,
    subject: `New partner application - ${name || email}`,
    html: `
<!DOCTYPE html><html lang="en"><head><meta charset="utf-8" /></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 16px;"><tr><td align="center">
    <table width="100%" style="max-width:520px;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.08);">
      <tr><td style="background:#0F3535;padding:28px 36px;">
        <p style="margin:0;color:#C9A24B;font-size:13px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;">The Golden Frame - Partner application</p>
      </td></tr>
      <tr><td style="padding:32px 36px 0;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9f9f9;border-radius:12px;padding:20px 24px;margin:0 0 24px;"><tr><td>
          <p style="margin:0 0 6px;font-size:13px;color:#52525b;"><strong style="color:#18181b;">Name:</strong> ${escapeHtml(name) || '-'}</p>
          <p style="margin:0 0 6px;font-size:13px;color:#52525b;"><strong style="color:#18181b;">Email:</strong> ${escapeHtml(email)}</p>
          <p style="margin:0 0 6px;font-size:13px;color:#52525b;"><strong style="color:#18181b;">Mobile:</strong> ${escapeHtml(mobile || '') || '-'}</p>
          <p style="margin:0 0 6px;font-size:13px;color:#52525b;"><strong style="color:#18181b;">City:</strong> ${escapeHtml(city || '') || '-'}</p>
          <p style="margin:0;font-size:13px;color:#52525b;"><strong style="color:#18181b;">Company:</strong> ${escapeHtml(company || '') || '-'}</p>
        </td></tr></table>
        ${message ? `<p style="margin:0 0 8px;font-size:14px;font-weight:600;color:#18181b;">Message</p><p style="margin:0 0 24px;font-size:14px;color:#3f3f46;line-height:1.6;white-space:pre-wrap;">${escapeHtml(message)}</p>` : ''}
        <div style="text-align:center;margin:0 0 12px;">
          <a href="${reviewUrl}&action=approve" style="display:inline-block;background:#C9A24B;color:#0F3535;font-size:14px;font-weight:700;text-decoration:none;padding:12px 26px;border-radius:999px;margin:0 6px 8px;">✓ Approve</a>
          <a href="${reviewUrl}&action=reject" style="display:inline-block;background:#ffffff;color:#3f3f46;border:1px solid #d4d4d8;font-size:14px;font-weight:700;text-decoration:none;padding:11px 26px;border-radius:999px;margin:0 6px 8px;">✕ Reject</a>
        </div>
        <p style="margin:0 0 24px;font-size:12px;color:#a1a1aa;text-align:center;">Opens a secure review page — no sign-in needed.</p>
      </td></tr>
      <tr><td style="padding:20px 36px 32px;border-top:1px solid #f4f4f5;">
        <p style="margin:0;font-size:12px;color:#a1a1aa;">Or manage all applications at ${appUrl()}/admin/partners</p>
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`,
  })
  if (error) throw new Error(`Resend partner-request email failed: ${error.name} - ${error.message}`)
}

// ── Partner: application approved ────────────────────────────────────────────
export async function sendPartnerApprovedEmail({ to, name }: { to: string; name?: string }) {
  if (!resend) return
  // Land them on the import screen, not the dashboard — a brand-new partner has no
  // albums yet, so bulk import is the first thing they actually need. The sign-in
  // step is unavoidable (magic link), but `next` carries them straight through.
  const loginUrl = `${appUrl()}/account/login?next=${encodeURIComponent('/partners/albums/import')}`
  const { error } = await resend.emails.send({
    from: `${fromName()} <${fromEmail()}>`,
    to,
    subject: `You're approved - welcome to The Golden Frame partners`,
    html: `
<!DOCTYPE html><html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 16px;"><tr><td align="center">
    <table width="100%" style="max-width:520px;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.08);">
      <tr><td style="background:#0F3535;padding:28px 36px;">
        <p style="margin:0;color:#ffffff;font-size:18px;font-weight:600;">The Golden Frame</p>
      </td></tr>
      <tr><td style="padding:36px 36px 0;">
        <h1 style="margin:0 0 8px;font-size:24px;font-weight:600;color:#18181b;">You're approved 🎉</h1>
        <p style="margin:0 0 24px;font-size:16px;color:#71717a;line-height:1.6;">
          Hi ${escapeHtml(name || 'there')}, your partner account is active. Sign in to create AR albums for your customers - upload photo &amp; video pairs, or bulk-import from Google Drive or a ZIP.
        </p>
        <div style="text-align:center;margin:0 0 28px;">
          <a href="${loginUrl}" style="display:inline-block;background:#C9A24B;color:#0F3535;font-size:14px;font-weight:700;text-decoration:none;padding:13px 30px;border-radius:999px;">Sign in &amp; import your first album</a>
        </div>
        <p style="margin:0 0 24px;font-size:13px;color:#a1a1aa;">We'll email you a secure sign-in link - no password needed. Once you're in, you'll land straight on the import screen.</p>
      </td></tr>
      <tr><td style="padding:20px 36px 32px;border-top:1px solid #f4f4f5;">
        <p style="margin:0;font-size:12px;color:#a1a1aa;">© ${new Date().getFullYear()} The Golden Frame</p>
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`,
  })
  if (error) throw new Error(`Resend partner-approved email failed: ${error.name} - ${error.message}`)
}

// ── Admin: partner album ready, QR attached ─────────────────────────────────
/**
 * Sent when a PARTNER creates an album. The QR is the deliverable, so it goes to
 * admins only — never to the partner — along with a ready-to-send draft the admin
 * can forward to the partner once payment clears.
 */
export async function sendPartnerAlbumAdminEmail({
  frameId, arUrl, qrDataUrl, count, albumName, partnerEmail, partnerCompany, source,
}: {
  frameId: string
  arUrl: string
  qrDataUrl: string
  count: number
  albumName?: string
  partnerEmail: string
  partnerCompany?: string | null
  source?: string | null
}) {
  const to = adminEmails()
  if (!resend || to.length === 0) return

  const shortRef = frameId.slice(-8).toUpperCase()
  const partnerLabel = partnerCompany ? `${partnerCompany} (${partnerEmail})` : partnerEmail

  // The QR is only attachable if album creation actually produced one.
  const attachments = qrDataUrl
    ? [{
        filename: `qr-${frameId}.png`,
        content: Buffer.from(qrDataUrl.replace(/^data:image\/png;base64,/, ''), 'base64'),
        inlineContentId: 'qrcode',
      }]
    : undefined

  // Plain-text draft the admin can copy straight into a reply to the partner.
  const draft = [
    `Subject: Your AR album is ready - ${albumName || shortRef}`,
    ``,
    `Hi${partnerCompany ? ` ${partnerCompany}` : ''},`,
    ``,
    `Your AR album "${albumName || shortRef}" is ready - ${count} photo${count === 1 ? '' : 's'}, one QR code for the whole album.`,
    `The QR code is attached to this email. Print it and place it with the photos; scanning it opens the AR viewer.`,
    ``,
    `Album reference: ${frameId}`,
    `AR link: ${arUrl}`,
    ``,
    `Thanks for your payment - shout if you need anything.`,
    ``,
    `- ${fromName()}`,
  ].join('\n')

  const { error } = await resend.emails.send({
    from: `${fromName()} <${fromEmail()}>`,
    to,
    replyTo: partnerEmail,
    subject: `Partner album ready #${shortRef} - ${partnerLabel} (QR attached, awaiting payment)`,
    html: `
<!DOCTYPE html><html lang="en"><head><meta charset="utf-8" /></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 16px;"><tr><td align="center">
    <table width="100%" style="max-width:560px;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.08);">

      <tr><td style="background:#0F3535;padding:28px 36px;">
        <p style="margin:0;color:#C9A24B;font-size:13px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;">Admin - Partner album</p>
        <p style="margin:4px 0 0;color:#ffffff;font-size:20px;font-weight:600;">Album #${shortRef}</p>
      </td></tr>

      <tr><td style="padding:32px 36px 0;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#fefce8;border:1px solid #fde68a;border-radius:12px;padding:14px 24px;margin:0 0 24px;"><tr><td>
          <p style="margin:0;font-size:14px;font-weight:700;color:#92400e;">Payment not yet confirmed - do not send the QR until it is.</p>
        </td></tr></table>

        <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9f9f9;border-radius:12px;padding:20px 24px;margin:0 0 24px;"><tr><td>
          <p style="margin:0 0 12px;font-size:14px;font-weight:600;color:#18181b;">Album details</p>
          <p style="margin:0 0 6px;font-size:13px;color:#52525b;"><strong style="color:#18181b;">Partner:</strong> ${escapeHtml(partnerLabel)}</p>
          <p style="margin:0 0 6px;font-size:13px;color:#52525b;"><strong style="color:#18181b;">Album name:</strong> ${escapeHtml(albumName || '-')}</p>
          <p style="margin:0 0 6px;font-size:13px;color:#52525b;"><strong style="color:#18181b;">Photos:</strong> ${count}</p>
          <p style="margin:0 0 6px;font-size:13px;color:#52525b;"><strong style="color:#18181b;">Source:</strong> ${escapeHtml(source || 'manual')}</p>
          <p style="margin:0;font-size:13px;color:#52525b;"><strong style="color:#18181b;">Album reference:</strong> ${frameId}</p>
        </td></tr></table>

        ${qrDataUrl ? `
        <p style="margin:0 0 12px;font-size:14px;font-weight:600;color:#18181b;">QR code (attached - forward this to the partner after payment)</p>
        <div style="text-align:center;margin:0 0 24px;">
          <img src="cid:qrcode" alt="Album QR code" style="width:200px;height:200px;border-radius:12px;border:1px solid #e4e4e7;" />
        </div>` : `
        <p style="margin:0 0 24px;font-size:13px;color:#b91c1c;">QR generation failed for this album - regenerate it before sending.</p>`}

        <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:16px 24px;margin:0 0 24px;"><tr><td>
          <p style="margin:0;font-size:13px;color:#166534;"><strong>AR viewer link:</strong><br />
            <a href="${arUrl}" style="color:#166534;word-break:break-all;">${arUrl}</a></p>
        </td></tr></table>

        <p style="margin:0 0 8px;font-size:14px;font-weight:600;color:#18181b;">Draft reply to the partner</p>
        <p style="margin:0 0 8px;font-size:12px;color:#a1a1aa;">Copy this once payment is confirmed, and attach the QR above.</p>
        <pre style="margin:0 0 24px;padding:16px 20px;background:#f4f4f5;border:1px solid #e4e4e7;border-radius:12px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:#3f3f46;white-space:pre-wrap;">${escapeHtml(draft)}</pre>
      </td></tr>

      <tr><td style="padding:20px 36px 32px;border-top:1px solid #f4f4f5;">
        <p style="margin:0;font-size:12px;color:#a1a1aa;">${fromName()} - Admin notification</p>
      </td></tr>

    </table>
  </td></tr></table>
</body></html>`,
    ...(attachments ? { attachments } : {}),
  })

  if (error) throw new Error(`Resend partner-album admin email failed: ${error.name} - ${error.message}`)
}

// ── Partner: album built, QR held until payment ─────────────────────────────
// Takes no arUrl on purpose — see the note in the body. The album link is
// withheld until payment clears.
export async function sendPartnerAlbumPendingEmail({
  to, frameId, count, albumName, partnerCompany,
}: {
  to: string
  frameId: string
  count: number
  albumName?: string
  partnerCompany?: string | null
}) {
  if (!resend) return

  const shortRef = frameId.slice(-8).toUpperCase()
  // Contact details come from the single source of truth in site-content, with an
  // env override in case the partner-facing number differs from the public one.
  const whatsappHref = process.env.NEXT_PUBLIC_WHATSAPP_URL ?? brand.whatsapp
  const contactEmail = process.env.EMAIL_FROM_ADDRESS ?? brand.email

  const { error } = await resend.emails.send({
    from: `${fromName()} <${fromEmail()}>`,
    to,
    subject: `Your AR album is ready - QR code pending payment (#${shortRef})`,
    html: `
<!DOCTYPE html><html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 16px;"><tr><td align="center">
    <table width="100%" style="max-width:520px;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.08);">

      <tr><td style="background:#0F3535;padding:28px 36px;">
        <p style="margin:0;color:#ffffff;font-size:18px;font-weight:600;">${fromName()}</p>
      </td></tr>

      <tr><td style="padding:36px 36px 0;">
        <h1 style="margin:0 0 8px;font-size:24px;font-weight:600;color:#18181b;">Your album is ready 🎉</h1>
        <p style="margin:0 0 24px;font-size:16px;color:#71717a;line-height:1.6;">
          Hi${partnerCompany ? ` ${escapeHtml(partnerCompany)}` : ' there'}, your AR album
          ${albumName ? `<strong style="color:#18181b;">${escapeHtml(albumName)}</strong>` : ''}
          is built - ${count} photo${count === 1 ? '' : 's'}, all linked to a single QR code.
        </p>

        <table width="100%" cellpadding="0" cellspacing="0" style="background:#fefce8;border:1px solid #fde68a;border-radius:12px;padding:16px 24px;margin:0 0 24px;"><tr><td>
          <p style="margin:0 0 8px;font-size:14px;font-weight:700;color:#92400e;">One step left: payment</p>
          <p style="margin:0;font-size:13px;color:#92400e;line-height:1.6;">
            We'll email you the QR code as soon as payment for this album is confirmed. Get in touch and we'll share
            the payment details.
          </p>
        </td></tr></table>

        <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9f9f9;border-radius:12px;padding:20px 24px;margin:0 0 24px;"><tr><td>
          <p style="margin:0 0 12px;font-size:14px;font-weight:600;color:#18181b;">Get in touch</p>
          <p style="margin:0 0 6px;font-size:13px;color:#52525b;">
            <strong style="color:#18181b;">WhatsApp:</strong>
            <a href="${whatsappHref}" style="color:#1d4ed8;">${whatsappHref}</a>
          </p>
          <p style="margin:0 0 6px;font-size:13px;color:#52525b;">
            <strong style="color:#18181b;">Email:</strong>
            <a href="mailto:${contactEmail}" style="color:#1d4ed8;">${contactEmail}</a>
          </p>
          <p style="margin:0;font-size:13px;color:#52525b;"><strong style="color:#18181b;">Quote this reference:</strong> ${frameId}</p>
        </td></tr></table>

        <!-- The AR URL is the deliverable. This email goes to a partner who has
             NOT paid yet, so linking it here handed over the album and made the
             withheld QR pointless — they could open it, share it, or generate
             their own QR from it. The reference above is enough to discuss the
             order; the link follows once payment clears. -->
      </td></tr>

      <tr><td style="padding:20px 36px 32px;border-top:1px solid #f4f4f5;">
        <p style="margin:0;font-size:12px;color:#a1a1aa;">© ${new Date().getFullYear()} ${fromName()}</p>
      </td></tr>

    </table>
  </td></tr></table>
</body></html>`,
  })

  if (error) throw new Error(`Resend partner-album pending email failed: ${error.name} - ${error.message}`)
}

// Escape user-supplied text before interpolating into the enquiry email HTML.
function escapeHtml(s: string) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

// ── Admin: someone submitted a collection link (Phase 4 · W4) ───────────────
//
// Admin-only on purpose. The submitter already saw a confirmation in the browser,
// and nothing is deliverable yet — the pairs still have to be turned into an
// album, and for partners payment comes first. So this is a work queue item, not
// a customer receipt.
export async function sendCollectionSubmittedAdminEmail({
  token, kind, label, count, contactName, contactEmail, contactPhone, contactAddress, note,
  receiptError = null,
}: {
  token: string
  kind: 'customer' | 'partner'
  label: string
  count: number
  contactName: string
  contactEmail: string
  contactPhone: string
  contactAddress: string
  note: string
  /** Set when the submitter's confirmation email failed — surfaced below. */
  receiptError?: string | null
}) {
  const to = adminEmails()
  if (!resend || to.length === 0) return

  const who = kind === 'partner' ? 'Partner' : 'Customer'
  const row = (k: string, v: string) =>
    `<p style="margin:0 0 6px;font-size:13px;color:#52525b;"><strong style="color:#18181b;">${k}:</strong> ${escapeHtml(v) || '-'}</p>`

  const html = `
    <div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;max-width:560px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 4px;font-size:18px;color:#18181b;">${who} uploaded ${count} pair${count === 1 ? '' : 's'}</h2>
      <p style="margin:0 0 20px;font-size:13px;color:#71717a;">${escapeHtml(label) || 'Collection link'}</p>
      <div style="background:#fafafa;border:1px solid #e4e4e7;border-radius:10px;padding:16px;margin-bottom:20px;">
        ${row('Name', contactName)}
        ${row('Email', contactEmail)}
        ${row('Phone', contactPhone)}
        ${row('Address', contactAddress)}
        ${note ? row('Note', note) : ''}
      </div>
      <p style="margin:0 0 8px;font-size:14px;color:#3f3f46;line-height:1.6;">
        Next: build the album from these pairs${kind === 'partner' ? ', then request payment before sending the QR' : ', then deliver the AR experience'}.
      </p>
      ${
        receiptError
          ? `<table width="100%" cellpadding="0" cellspacing="0" style="background:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding:14px 18px;margin:14px 0 0;"><tr><td>
               <p style="margin:0 0 4px;font-size:13px;font-weight:700;color:#991b1b;">⚠️ They did NOT receive a confirmation email</p>
               <p style="margin:0;font-size:13px;color:#7f1d1d;line-height:1.6;">
                 Sending to ${escapeHtml(contactEmail)} failed: ${escapeHtml(receiptError)}.<br />
                 Check the address for a typo and contact them another way — they're waiting to hear from us.
               </p>
             </td></tr></table>`
          : ''
      }
      <p style="margin:0;font-size:12px;color:#a1a1aa;">Link token: ${escapeHtml(token)}</p>
    </div>`

  await resend.emails.send({
    from: `${fromName()} <${fromEmail()}>`,
    to,
    replyTo: contactEmail || undefined,
    subject: `${who} upload: ${count} pair${count === 1 ? '' : 's'} — ${contactName || contactEmail || token}`,
    html,
  })
}

// ── Submitter: "we've got your files" (Phase 4 · W4) ────────────────────────
//
// Sent to whoever uploaded through a collection link. Carries NO QR and NO AR
// link, deliberately: at this point nothing is built yet, and for partners the
// deliverable is withheld until payment clears anyway. Its only jobs are to
// confirm the files arrived and to say what happens next.
export async function sendCollectionReceivedEmail({
  to, name, kind, count,
}: {
  to: string
  name: string
  kind: 'customer' | 'partner'
  count: number
}) {
  if (!resend || !to) return

  const pairs = `${count} photo${count === 1 ? '' : 's'} and video${count === 1 ? '' : 's'}`
  const who = kind === 'partner' ? 'your client’s AR experience' : 'your AR experience'

  // Three numbered steps rather than a paragraph: the sequence (review → payment
  // → delivery) is the whole message, and a wall of prose buries the 24-hour
  // commitment and the fact that payment comes before delivery.
  const step = (n: string, title: string, body: string) => `
            <tr><td style="padding:0 0 18px;">
              <table cellpadding="0" cellspacing="0"><tr>
                <td valign="top" width="32">
                  <div style="width:24px;height:24px;border-radius:12px;background:#18181b;color:#ffffff;font-size:12px;font-weight:700;text-align:center;line-height:24px;">${n}</div>
                </td>
                <td valign="top" style="padding-left:12px;">
                  <p style="margin:0 0 3px;font-size:14px;font-weight:600;color:#18181b;">${title}</p>
                  <p style="margin:0;font-size:13px;color:#52525b;line-height:1.6;">${body}</p>
                </td>
              </tr></table>
            </td></tr>`

  const { error } = await resend.emails.send({
    from: `${fromName()} <${fromEmail()}>`,
    to,
    replyTo: fromEmail(),
    subject: `Thank you — we've received your ${pairs}`,
    html: `
<!DOCTYPE html><html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 16px;"><tr><td align="center">
    <table width="100%" style="max-width:540px;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.08);">

      <tr><td style="background:#0F3535;padding:30px 36px;">
        <p style="margin:0;color:#f9e6c2;font-size:19px;font-weight:600;letter-spacing:-0.3px;">${fromName()}</p>
        <p style="margin:5px 0 0;color:rgba(249,230,194,0.65);font-size:12px;letter-spacing:0.09em;text-transform:uppercase;">Upload received</p>
      </td></tr>

      <tr><td style="padding:36px 36px 8px;">
        <h1 style="margin:0 0 10px;font-size:24px;font-weight:600;color:#18181b;letter-spacing:-0.4px;">
          Thank you, ${escapeHtml(name) || 'there'} 🎉
        </h1>
        <p style="margin:0 0 8px;font-size:16px;color:#52525b;line-height:1.65;">
          We've safely received your <strong style="color:#18181b;">${pairs}</strong>. They're with our
          team now, and we'll take great care of them.
        </p>
        <p style="margin:0 0 26px;font-size:16px;color:#52525b;line-height:1.65;">
          Here's exactly what happens from here.
        </p>

        <table width="100%" cellpadding="0" cellspacing="0" style="background:#fafafa;border:1px solid #e4e4e7;border-radius:14px;padding:22px 24px 6px;margin:0 0 26px;">
          ${step('1', 'We review your files', `Our team checks every photo and video within <strong style="color:#18181b;">24 hours</strong>. If anything needs attention, we'll contact you personally — you don't need to do a thing.`)}
          ${step('2', 'We confirm your order', `We'll be in touch with the payment details. Nothing is charged automatically, and you can ask us anything before going ahead.`)}
          ${step('3', `We deliver ${who}`, `Once payment clears, we'll send ${who} through, ready to scan and share.`)}
        </table>

        <table width="100%" cellpadding="0" cellspacing="0" style="background:#fefce8;border:1px solid #fde68a;border-radius:12px;padding:16px 22px;margin:0 0 8px;">
          <tr><td>
            <p style="margin:0;font-size:13px;color:#92400e;line-height:1.6;">
              <strong>Questions in the meantime?</strong><br />
              Simply reply to this email — it comes straight to our team and we'll get back to you.
            </p>
          </td></tr>
        </table>
      </td></tr>

      <tr><td style="padding:22px 36px 32px;border-top:1px solid #f4f4f5;">
        <p style="margin:0;font-size:12px;color:#a1a1aa;line-height:1.6;">
          Thank you for trusting us with your memories.<br />
          — The ${fromName()} team<br /><br />
          © ${new Date().getFullYear()} ${fromName()}
        </p>
      </td></tr>

    </table>
  </td></tr></table>
</body></html>`,
  })

  if (error) throw new Error(`Resend collection email failed: ${error.name} - ${error.message}`)
}

// Legacy alias kept for any existing callers
export { sendCustomerConfirmationEmail as sendQREmail }
