export const STORAGE_KEY = 'tasks'
export const STATUS = { IN_PROGRESS: 'Pågående', DONE: 'Slutförd' }
export const MAX_TITLE_LENGTH = 100

export function createTask(title, description = '') {
  if (typeof title !== 'string' || title.trim() === '') {
    throw new Error('Title is required')
  }
  if (title.trim().length > MAX_TITLE_LENGTH) {
    throw new Error(`Title must be at most ${MAX_TITLE_LENGTH} characters`)
  }
  return {
    id: crypto.randomUUID(),
    title: title.trim(),
    description: typeof description === 'string' ? description.trim() : '',
    status: STATUS.IN_PROGRESS,
  }
}

export function completeTask(tasks, id) {
  return tasks.map((t) => (t.id === id ? { ...t, status: STATUS.DONE } : t))
}

export function deleteTask(tasks, id) {
  return tasks.filter((t) => t.id !== id)
}

export function countCompleted(tasks) {
  return tasks.filter((t) => t.status === STATUS.DONE).length
}

export function loadTasks(storage = localStorage) {
  const raw = storage.getItem(STORAGE_KEY)
  if (!raw) return []
  const parsed = JSON.parse(raw) // kastar vid korrupt data, anroparen loggar felet
  return Array.isArray(parsed) ? parsed : []
}

// simulateFailure används för incidentsimuleringen: lagringen "går sönder".
export function saveTasks(tasks, storage = localStorage, { simulateFailure = false } = {}) {
  if (simulateFailure) throw new Error('Failed to save task')
  storage.setItem(STORAGE_KEY, JSON.stringify(tasks))
}
