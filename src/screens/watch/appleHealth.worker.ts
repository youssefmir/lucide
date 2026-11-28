import { appleXml, summarizeAppleHealth } from './appleHealth'

self.addEventListener('message', async (event: MessageEvent<File>) => {
  try {
    const data = await summarizeAppleHealth(await appleXml(event.data))
    self.postMessage({ data })
  } catch {
    self.postMessage({ error: 'Could not read this Apple Health export. Choose the original ZIP or its export.xml file.' })
  }
})
