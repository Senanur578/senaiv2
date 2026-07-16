// Üretim işlerini Cloud Tasks'a bırakan üretici. Worker POST /tasks/process ile
// alır (OIDC). Eski BullMQ/Redis üreticisinin yerini alır — Redis bağımlılığı yok.
const PROJECT = process.env.GOOGLE_PROJECT_ID || 'marjinx-sena'
const LOCATION = process.env.GOOGLE_LOCATION || 'us-central1'
const QUEUE = process.env.CLOUD_TASKS_QUEUE || 'posemod-generation'
const WORKER_URL = process.env.WORKER_URL || ''
const INVOKER_SA = process.env.TASKS_INVOKER_SA || ''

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
  if (!WORKER_URL) throw new Error('WORKER_URL tanımlı değil (Cloud Tasks üretici)')
  const c = client()
  const parent = c.queuePath(PROJECT, LOCATION, QUEUE)
  await c.createTask({
    parent,
    task: {
      httpRequest: {
        httpMethod: 'POST',
        url: `${WORKER_URL}/tasks/process`,
        headers: { 'Content-Type': 'application/json' },
        body: Buffer.from(JSON.stringify({ name, data })),
        oidcToken: { serviceAccountEmail: INVOKER_SA, audience: WORKER_URL },
      },
      dispatchDeadline: { seconds: 1800 },
    },
  })
}

// Eski arayüzle uyumlu: generationQueue.add(name, data)
export const generationQueue = { add }
