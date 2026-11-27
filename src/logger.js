// Enkel logger: skriver till konsolen och sparar posterna i minnet så att UI:t kan visa dem.
const entries = []
const listeners = new Set()

export function formatLog(level, message, date = new Date()) {
  const time = date.toLocaleTimeString('sv-SE', { hour12: false })
  return `[${level}] ${time} - ${message}`
}

function write(level, message) {
  const line = formatLog(level, message)
  entries.push(line)
  if (level === 'ERROR') console.error(line)
  else console.info(line)
  listeners.forEach((fn) => fn([...entries]))
  return line
}

export const logger = {
  info: (message) => write('INFO', message),
  error: (message) => write('ERROR', message),
  getEntries: () => [...entries],
  subscribe(fn) {
    listeners.add(fn)
    return () => listeners.delete(fn)
  },
  clear() {
    entries.length = 0
    listeners.forEach((fn) => fn([]))
  },
}
