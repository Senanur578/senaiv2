// Üretim işlerini Cloud Tasks'a bırakan üretici. Worker POST /tasks/process ile
// alır (OIDC). Eski BullMQ/Redis üreticisinin yerini alır — Redis bağımlılığı yok.
import { offloadTaskImages } from './taskImages'

const PROJECT = process.env.GOOGLE_PROJECT_ID || 'marjinx-sena'
const LOCATION = process.env.GOOGLE_LOCATION || 'us-central1'
const QUEUE = process.env.CLOUD_TASKS_QUEUE || 'posemod-generation'
const WORKER_URL = process.env.WORKER_URL || ''
const INVOKER_SA = process.env.TASKS_INVOKER_SA || ''

// Cloud Tasks sert limiti 1 MB (aşınca INVALID_ARGUMENT: Task size too large).
// Görseller artık GCS'e taşınıyor; bu yalnızca son emniyet kemeri.
const MAX_TASK_BODY_BYTES = 900 * 1024

export class TaskPayloadTooLargeError extends Error {
  statusCode = 413
  code = 'TASK_PAYLOAD_TOO_LARGE'
  constructor(bytes: number) {
    super(`Task payload too large: ${bytes} bytes (limit ${MAX_TASK_BODY_BYTES})`)
    this.name = 'TaskPayloadTooLargeError'
  }
}

// Lazy: @google-cloud/tasks yalnızca ilk enqueue'da yüklenir (build-time page-data
// toplamada dinamik proto yüklemesine takılmamak için).
let _client: any = null
function client(): any {
  if (!_client) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { CloudTasksClient } = require('@google-cloud/tasks')
    _client = new CloudTasksClient()
  }
  return _client
}

async function add(name: string, data: any): Promise<void> {
  // LOCAL_MODE: Cloud Tasks yerine in-process üretim. Görseller inline (base64)
  // kalır — GCS offload/hydrate atlanır. İdempotent claim runner içinde korunur.
  if (process.env.LOCAL_MODE === 'true') {
    const { runLocalTask } = await import('@/worker/runner')
    runLocalTask(name, data)
    return
  }

  if (!WORKER_URL) throw new Error('WORKER_URL tanımlı değil (Cloud Tasks üretici)')
  const c = client()
  const parent = c.queuePath(PROJECT, LOCATION, QUEUE)

  // Referans görselleri GCS'e taşı → payload küçük kalır (1 MB limiti kök nedendi).
  const payloadData = await offloadTaskImages(data)
  const body = Buffer.from(JSON.stringify({ name, data: payloadData }))
  if (body.length > MAX_TASK_BODY_BYTES) {
    throw new TaskPayloadTooLargeError(body.length)
  }

  await c.createTask({
    parent,
    task: {
      httpRequest: {
        httpMethod: 'POST',
        url: `${WORKER_URL}/tasks/process`,
        headers: { 'Content-Type': 'application/json' },
        body,
        oidcToken: { serviceAccountEmail: INVOKER_SA, audience: WORKER_URL },
      },
      // Üretim süresine göre 15 dk: bunu aşan iş zaten takılmıştır (retry politikası
      // kuyrukta max 2 deneme = 1 retry; worker idempotent claim ile çift üretimi engeller).
      dispatchDeadline: { seconds: 900 },
    },
  })
}

// Eski arayüzle uyumlu: generationQueue.add(name, data)
export const generationQueue = { add }
