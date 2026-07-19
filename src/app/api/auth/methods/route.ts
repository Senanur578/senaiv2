// Hangi giriş yöntemleri aktif? Anahtar yoksa istemci butonu gizler/"yakında" gösterir.
export async function GET() {
  return Response.json({
    password: true,
    otp: !!process.env.RESEND_API_KEY,
    google: !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  })
}
