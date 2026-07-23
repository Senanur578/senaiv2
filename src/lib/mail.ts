import { Resend } from 'resend'

// Resend ile e-posta. Anahtar yoksa devre dışı (uygulama çökmez; OTP butonu "yakında").
// Domain doğrulanana kadar RESEND_FROM verilmezse Resend'in onboarding adresi kullanılır.
const FROM = process.env.RESEND_FROM || 'Posemod <onboarding@resend.dev>'

export function mailEnabled(): boolean {
  return !!process.env.RESEND_API_KEY
}

let _client: Resend | null = null
function client(): Resend {
  if (!_client) _client = new Resend(process.env.RESEND_API_KEY!)
  return _client
}

function otpEmailHtml(code: string): string {
  const spaced = code.split('').join(' ')
  return `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#0f1115;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0f1115;padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;background:#171a21;border:1px solid #262b36;border-radius:16px;overflow:hidden;">
        <tr><td style="padding:28px 32px 8px;">
          <div style="font-size:20px;font-weight:800;letter-spacing:-0.02em;color:#ffffff;">Posemod</div>
        </td></tr>
        <tr><td style="padding:4px 32px 0;">
          <p style="margin:0;color:#c4c9d4;font-size:15px;line-height:1.5;">Giriş kodunuz aşağıda. Bu kodu giriş ekranına yazın.</p>
        </td></tr>
        <tr><td style="padding:22px 32px;">
          <div style="background:#0f1115;border:1px solid #2b313d;border-radius:12px;padding:20px;text-align:center;">
            <div style="font-size:34px;font-weight:800;letter-spacing:10px;color:#ffffff;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">${spaced}</div>
          </div>
        </td></tr>
        <tr><td style="padding:0 32px 8px;">
          <p style="margin:0;color:#8b91a0;font-size:13px;line-height:1.6;">Bu kod <strong style="color:#c4c9d4;">10 dakika</strong> geçerlidir ve yalnızca bir kez kullanılabilir. Bu isteği siz yapmadıysanız bu e-postayı yok sayabilirsiniz.</p>
        </td></tr>
        <tr><td style="padding:16px 32px 28px;border-top:1px solid #262b36;">
          <p style="margin:0;color:#5b616e;font-size:12px;">© Posemod · Bu otomatik bir e-postadır, yanıtlamayın.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export interface ContactNotification {
  name: string
  phone: string
  email?: string | null
  company?: string | null
  category?: string | null
  message: string
}

/**
 * Kamu tanıtım sitesi /iletisim talep formu bildirimi → info@posemod.com.
 * RESEND_API_KEY yoksa sessizce false döner (kayıt yine DB'ye düşer).
 */
export async function sendContactNotification(req: ContactNotification): Promise<boolean> {
  if (!mailEnabled()) return false
  const to = process.env.CONTACT_NOTIFY_TO || 'info@posemod.com'
  const rows: Array<[string, string]> = [
    ['Ad Soyad', req.name],
    ['Telefon', req.phone],
    ['E-posta', req.email || '—'],
    ['Firma / Marka', req.company || '—'],
    ['Ürün kategorisi', req.category || '—'],
  ]
  const rowsHtml = rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 12px;color:#8b91a0;font-size:13px;white-space:nowrap;">${k}</td><td style="padding:6px 12px;color:#e6e8ee;font-size:14px;font-weight:600;">${escapeHtml(v)}</td></tr>`,
    )
    .join('')
  const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"></head>
<body style="margin:0;background:#0f1115;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;padding:24px;">
  <div style="max-width:520px;margin:0 auto;background:#171a21;border:1px solid #262b36;border-radius:16px;overflow:hidden;">
    <div style="padding:24px 28px 8px;font-size:18px;font-weight:800;color:#fff;">Yeni ürün çekim talebi</div>
    <table style="width:100%;border-collapse:collapse;padding:8px 16px;">${rowsHtml}</table>
    <div style="padding:8px 28px 4px;color:#8b91a0;font-size:13px;">Mesaj</div>
    <div style="margin:0 20px 20px;padding:14px;background:#0f1115;border:1px solid #2b313d;border-radius:12px;color:#e6e8ee;font-size:14px;line-height:1.6;white-space:pre-wrap;">${escapeHtml(req.message)}</div>
  </div>
</body></html>`
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n') + `\n\nMesaj:\n${req.message}`
  const { error } = await client().emails.send({
    from: FROM,
    to,
    replyTo: req.email || undefined,
    subject: `Yeni çekim talebi — ${req.name}`,
    html,
    text,
  })
  if (error) {
    const msg = typeof error === 'string' ? error : ((error as { message?: string }).message || 'mail_send_failed')
    throw new Error(msg)
  }
  return true
}

// OTP e-postası gönder. Kod ASLA loglanmaz.
export async function sendOtpEmail(email: string, code: string): Promise<void> {
  if (!mailEnabled()) throw new Error('MAIL_DISABLED')
  const { error } = await client().emails.send({
    from: FROM,
    to: email,
    subject: 'Posemod giriş kodunuz',
    html: otpEmailHtml(code),
    text: `Posemod giriş kodunuz: ${code}\nBu kod 10 dakika geçerlidir ve yalnızca bir kez kullanılabilir.\nBu isteği siz yapmadıysanız bu e-postayı yok sayın.`,
  })
  if (error) {
    const msg = typeof error === 'string' ? error : ((error as { message?: string }).message || 'mail_send_failed')
    throw new Error(msg)
  }
}
