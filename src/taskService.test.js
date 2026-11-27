import { describe, it, expect, vi, afterEach } from 'vitest'
import {
  STATUS,
  STORAGE_KEY,
  MAX_TITLE_LENGTH,
  createTask,
  completeTask,
  deleteTask,
  countCompleted,
  loadTasks,
  saveTasks,
} from './taskService'
import { formatLog, logger } from './logger'

// Minimal in-memory ersättning för localStorage så att testerna körs i Node.
function fakeStorage(initial = {}) {
  const data = { ...initial }
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v) },
    data,
  }
}

describe('G – grundfunktionalitet', () => {
  it('skapar en uppgift med korrekt information', () => {
    const task = createTask('Learn Vitest', 'Skriv enhetstester')
    expect(task).toMatchObject({
      title: 'Learn Vitest',
      description: 'Skriv enhetstester',
      status: STATUS.IN_PROGRESS,
    })
    expect(task.id).toBeTypeOf('string')
  })

  it('kan inte skapa en uppgift utan titel', () => {
    expect(() => createTask('')).toThrow('Title is required')
  })

  it('ändrar status till Slutförd', () => {
    const a = createTask('A')
    const b = createTask('B')
    const result = completeTask([a, b], a.id)
    expect(result[0].status).toBe(STATUS.DONE)
    expect(result[1].status).toBe(STATUS.IN_PROGRESS)
  })

  it('tar bort en uppgift', () => {
    const a = createTask('A')
    const b = createTask('B')
    const result = deleteTask([a, b], a.id)
    expect(result).toEqual([b])
  })

  it('beräknar antalet slutförda uppgifter korrekt', () => {
    const tasks = [createTask('A'), createTask('B'), createTask('C')]
    const done = completeTask(completeTask(tasks, tasks[0].id), tasks[2].id)
    expect(countCompleted(done)).toBe(2)
    expect(countCompleted([])).toBe(0)
  })
})

describe('VG – ogiltig inmatning och gränsfall', () => {
  it.each([['   '], [null], [undefined], [42]])('avvisar ogiltig titel %j', (title) => {
    expect(() => createTask(title)).toThrow('Title is required')
  })

  it('trimmar blanksteg och avvisar för lång titel', () => {
    expect(createTask('  Hej  ', '  text ').title).toBe('Hej')
    expect(createTask('x'.repeat(MAX_TITLE_LENGTH)).title).toHaveLength(MAX_TITLE_LENGTH)
    expect(() => createTask('x'.repeat(MAX_TITLE_LENGTH + 1))).toThrow('at most')
  })

  it('påverkar inte listan när id saknas', () => {
    const tasks = [createTask('A')]
    expect(completeTask(tasks, 'finns-inte')).toEqual(tasks)
    expect(deleteTask(tasks, 'finns-inte')).toEqual(tasks)
  })
})

describe('VG – lagring', () => {
  it('sparade uppgifter finns kvar när de läses in igen (siduppdatering)', () => {
    const storage = fakeStorage()
    const tasks = [createTask('Kvar efter reload')]
    saveTasks(tasks, storage)
    expect(loadTasks(storage)).toEqual(tasks)
  })

  it('returnerar tom lista när inget finns sparat eller datan inte är en lista', () => {
    expect(loadTasks(fakeStorage())).toEqual([])
    expect(loadTasks(fakeStorage({ [STORAGE_KEY]: '{"a":1}' }))).toEqual([])
  })

  it('kastar fel vid korrupt data i localStorage', () => {
    expect(() => loadTasks(fakeStorage({ [STORAGE_KEY]: '{trasig' }))).toThrow()
  })

  it('kastar "Failed to save task" vid simulerat lagringsfel och skriver inget', () => {
    const storage = fakeStorage()
    expect(() => saveTasks([createTask('A')], storage, { simulateFailure: true })).toThrow(
      'Failed to save task',
    )
    expect(storage.data[STORAGE_KEY]).toBeUndefined()
  })

  it('kastar vidare fel när lagringen är full (QuotaExceededError)', () => {
    const storage = {
      setItem: () => { throw new DOMException('quota', 'QuotaExceededError') },
    }
    expect(() => saveTasks([createTask('A')], storage)).toThrow('quota')
  })
})

describe('VG – loggning', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    logger.clear()
  })

  it('formaterar loggrad med nivå, tidsstämpel och meddelande', () => {
    const line = formatLog('INFO', 'Task created: "Learn Vitest"', new Date(2026, 0, 1, 10, 30, 15))
    expect(line).toBe('[INFO] 10:30:15 - Task created: "Learn Vitest"')
  })

  it('skriver fel till console.error och sparar posten', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    logger.error('Failed to save task')
    expect(spy).toHaveBeenCalledWith(expect.stringMatching(/^\[ERROR\] \d{2}:\d{2}:\d{2} - Failed to save task$/))
    expect(logger.getEntries()).toHaveLength(1)
  })
})
