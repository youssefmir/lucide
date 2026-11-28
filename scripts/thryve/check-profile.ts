import { createThryveClient, ThryveRequestError } from '../../server/thryve.ts'

function isDay(value: string | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const timestamp = Date.parse(value)
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value
}

async function main() {
  const [from, to] = process.argv.slice(2)
  if (!isDay(from) || !isDay(to) || from > to) {
    console.error('Pass an ordered date range with npm run thryve:check -- YYYY-MM-DD YYYY-MM-DD')
    process.exitCode = 1
    return
  }

  const { THRYVE_ACCOUNT_AUTH: account, THRYVE_APP_AUTH: app, THRYVE_END_USER_ID: token } = process.env
  if (!account?.includes(':') || !app?.includes(':') || !token?.trim()) {
    console.error('Set THRYVE_ACCOUNT_AUTH, THRYVE_APP_AUTH and THRYVE_END_USER_ID in the server environment.')
    process.exitCode = 1
    return
  }

  const { steps, sleepMinutes } = await createThryveClient(account, app, fetch, 'qa').summary(token.trim(), { from, to })
  console.log(JSON.stringify({ stepsDays: steps?.days ?? 0, sleepDays: sleepMinutes?.days ?? 0 }))
  if (!steps && !sleepMinutes) process.exitCode = 2
}

try {
  await main()
} catch (error) {
  console.error(error instanceof ThryveRequestError ? error.message : 'Thryve QA check failed.')
  process.exitCode = 1
}
