import { isDatabaseUnavailable } from './database'

export function getPublicErrorMessage(error: unknown, fallback = 'Sunucu hatası') {
  const details = error as {
    code?: string
    message?: string
    cause?: { code?: string; message?: string }
  }

  const code = details?.code ?? details?.cause?.code
  const message = `${details?.message ?? ''} ${details?.cause?.message ?? ''}`.toLowerCase()

  if (isDatabaseUnavailable(error) || code === 'P1001' || message.includes('econnrefused') || message.includes("can't reach database")) {
    return 'Veritabani baglantisi kurulamadı. PostgreSQL servisini başlatıp tekrar deneyin.'
  }

  // Cloud Tasks 1 MB görev limiti — kullanıcıya "başlatılamadı" yerine ne yapacağını söyle.
  if (code === 'TASK_PAYLOAD_TOO_LARGE' || message.includes('task size too large')) {
    return 'Yüklediğiniz görseller çok büyük. Daha küçük (veya daha az) referans görseliyle tekrar deneyin.'
  }

  if (message.includes('cloud tasks') || message.includes('cloudtasks')) {
    return 'Kuyruk servisine baglanılamadı. Lütfen daha sonra tekrar deneyin.'
  }

  if (message.includes('permission') || message.includes('storage') || message.includes('bucket')) {
    return 'Görseller depolamaya yazılamadı. Lütfen daha sonra tekrar deneyin.'
  }

  return fallback
}

export function getErrorStatus(error: unknown, fallback = 500) {
  const details = error as {
    code?: string
    message?: string
    cause?: { code?: string; message?: string }
  }

  const code = details?.code ?? details?.cause?.code
  const message = `${details?.message ?? ''} ${details?.cause?.message ?? ''}`.toLowerCase()

  if (isDatabaseUnavailable(error) || code === 'P1001' || message.includes('econnrefused') || message.includes("can't reach database")) {
    return 503
  }

  if (message.includes('redis') || message.includes('bullmq')) {
    return 503
  }

  if (code === 'TASK_PAYLOAD_TOO_LARGE' || message.includes('task size too large')) {
    return 413
  }

  return fallback
}
