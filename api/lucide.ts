import { createApp } from '../server/app.ts'

const app = createApp({ staticRoot: null })

export default { fetch: app.fetch }
