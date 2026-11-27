import { useEffect, useState } from 'react'
import {
  STATUS,
  completeTask,
  countCompleted,
  createTask,
  deleteTask,
  loadTasks,
  saveTasks,
} from './taskService'
import { logger } from './logger'

function initialTasks() {
  try {
    return loadTasks()
  } catch (e) {
    logger.error(`Failed to load tasks: ${e.message}`)
    return []
  }
}

export default function App() {
  const [tasks, setTasks] = useState(initialTasks)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')
  const [simulateFailure, setSimulateFailure] = useState(false)
  const [metrics, setMetrics] = useState({ created: 0, errors: logger.getEntries().filter((l) => l.startsWith('[ERROR]')).length })
  const [logs, setLogs] = useState(logger.getEntries)

  useEffect(() => logger.subscribe(setLogs), [])

  function fail(message) {
    logger.error(message)
    setError(message)
    setMetrics((m) => ({ ...m, errors: m.errors + 1 }))
  }

  // Sparar först, uppdaterar state bara om lagringen lyckades så att UI och localStorage inte glider isär.
  function persist(next) {
    saveTasks(next, localStorage, { simulateFailure })
    setTasks(next)
  }

  function handleSubmit(e) {
    e.preventDefault()
    let task
    try {
      task = createTask(title, description)
    } catch (err) {
      return fail(`Invalid task: ${err.message}`)
    }
    try {
      persist([...tasks, task])
    } catch (err) {
      return fail(`${err.message}: "${task.title}"`)
    }
    logger.info(`Task created: "${task.title}"`)
    setMetrics((m) => ({ ...m, created: m.created + 1 }))
    setTitle('')
    setDescription('')
    setError('')
  }

  function handleComplete(task) {
    try {
      persist(completeTask(tasks, task.id))
      logger.info(`Task completed: "${task.title}"`)
    } catch (err) {
      fail(`Failed to update task: "${task.title}" (${err.message})`)
    }
  }

  function handleDelete(task) {
    try {
      persist(deleteTask(tasks, task.id))
      logger.info(`Task deleted: "${task.title}"`)
    } catch (err) {
      fail(`Failed to delete task: "${task.title}" (${err.message})`)
    }
  }

  function toggleIncident(on) {
    setSimulateFailure(on)
    if (on) logger.info('Incident simulation enabled: storage unavailable')
    else {
      logger.info('Incident simulation disabled: normal mode restored')
      setError('')
    }
  }

  return (
    <main>
      <h1>Task Manager</h1>

      <form onSubmit={handleSubmit} aria-label="Skapa uppgift">
        <label>
          Titel
          <input value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label>
          Beskrivning
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <button type="submit">Skapa uppgift</button>
        {error && <p role="alert" className="error">{error}</p>}
      </form>

      <section aria-labelledby="tasks-heading">
        <h2 id="tasks-heading">Uppgifter ({tasks.length})</h2>
        {tasks.length === 0 && <p>Inga uppgifter ännu.</p>}
        <ul aria-label="Uppgiftslista">
          {tasks.map((task) => (
            <li key={task.id} data-testid="task-item">
              <h3>{task.title}</h3>
              {task.description && <p>{task.description}</p>}
              <p>
                Status: <span data-testid="task-status">{task.status}</span>
              </p>
              {task.status !== STATUS.DONE && (
                <button onClick={() => handleComplete(task)}>Markera som slutförd</button>
              )}
              <button onClick={() => handleDelete(task)}>Ta bort</button>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="monitor-heading" className="monitor">
        <h2 id="monitor-heading">Monitorering</h2>
        <dl>
          <dt>Skapade uppgifter</dt>
          <dd data-testid="metric-created">{metrics.created}</dd>
          <dt>Fel</dt>
          <dd data-testid="metric-errors">{metrics.errors}</dd>
          <dt>Slutförda uppgifter</dt>
          <dd data-testid="metric-completed">{countCompleted(tasks)}</dd>
        </dl>
        <label>
          <input
            type="checkbox"
            checked={simulateFailure}
            onChange={(e) => toggleIncident(e.target.checked)}
          />
          Simulera lagringsfel (incident)
        </label>
        <h3>Logg</h3>
        <pre data-testid="log-output">{logs.join('\n')}</pre>
      </section>
    </main>
  )
}
