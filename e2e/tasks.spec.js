import { test, expect } from '@playwright/test'

async function createTask(page, title, description = '') {
  await page.getByLabel('Titel').fill(title)
  await page.getByLabel('Beskrivning').fill(description)
  await page.getByRole('button', { name: 'Skapa uppgift' }).click()
}

const taskItem = (page, title) => page.getByTestId('task-item').filter({ hasText: title })

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test.describe('G – användarflöden', () => {
  test('Test 1 – skapa uppgift', async ({ page }) => {
    await createTask(page, 'Learn Playwright', 'Skriv E2E-tester')
    await expect(taskItem(page, 'Learn Playwright')).toBeVisible()
    await expect(taskItem(page, 'Learn Playwright')).toContainText('Skriv E2E-tester')
    await expect(taskItem(page, 'Learn Playwright').getByTestId('task-status')).toHaveText('Pågående')
  })

  test('Test 2 – slutför uppgift', async ({ page }) => {
    await createTask(page, 'Att slutföra')
    const item = taskItem(page, 'Att slutföra')
    await item.getByRole('button', { name: 'Markera som slutförd' }).click()
    await expect(item.getByTestId('task-status')).toHaveText('Slutförd')
    await expect(page.getByTestId('metric-completed')).toHaveText('1')
  })

  test('Test 3 – ta bort uppgift', async ({ page }) => {
    await createTask(page, 'Att ta bort')
    await expect(taskItem(page, 'Att ta bort')).toBeVisible()
    await taskItem(page, 'Att ta bort').getByRole('button', { name: 'Ta bort' }).click()
    await expect(taskItem(page, 'Att ta bort')).toHaveCount(0)
  })
})

test.describe('VG – gränsfall, lagring och incident', () => {
  test('tom eller blank titel skapar ingen uppgift och visar fel', async ({ page }) => {
    await createTask(page, '   ', 'bara beskrivning')
    await expect(page.getByRole('alert')).toContainText('Title is required')
    await expect(page.getByTestId('task-item')).toHaveCount(0)
    await expect(page.getByTestId('metric-errors')).toHaveText('1')
  })

  test('uppgifter och status finns kvar efter siduppdatering', async ({ page }) => {
    await createTask(page, 'Överlever reload')
    await taskItem(page, 'Överlever reload').getByRole('button', { name: 'Markera som slutförd' }).click()
    await page.reload()
    await expect(taskItem(page, 'Överlever reload').getByTestId('task-status')).toHaveText('Slutförd')
  })

  test('incident: lagringsfel loggas, räknas och kan återställas', async ({ page }) => {
    const consoleErrors = []
    page.on('console', (msg) => msg.type() === 'error' && consoleErrors.push(msg.text()))

    await page.getByLabel('Simulera lagringsfel (incident)').check()
    await createTask(page, 'Sparas inte')

    await expect(page.getByRole('alert')).toContainText('Failed to save task')
    await expect(page.getByTestId('task-item')).toHaveCount(0)
    await expect(page.getByTestId('metric-errors')).toHaveText('1')
    await expect(page.getByTestId('metric-created')).toHaveText('0')
    await expect(page.getByTestId('log-output')).toContainText(/\[ERROR\] \d{2}:\d{2}:\d{2} - Failed to save task/)
    expect(consoleErrors.some((t) => t.includes('Failed to save task'))).toBe(true)

    // Återställ till normalt läge och verifiera att problemet är löst.
    await page.getByLabel('Simulera lagringsfel (incident)').uncheck()
    await createTask(page, 'Sparas igen')
    await expect(taskItem(page, 'Sparas igen')).toBeVisible()
    await expect(page.getByTestId('metric-created')).toHaveText('1')
    await page.reload()
    await expect(taskItem(page, 'Sparas igen')).toBeVisible()
    await expect(taskItem(page, 'Sparas inte')).toHaveCount(0)
  })

  test('korrupt data i localStorage kraschar inte appen och loggas som fel', async ({ page }) => {
    await page.evaluate(() => localStorage.setItem('tasks', '{trasig json'))
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Task Manager' })).toBeVisible()
    await expect(page.getByText('Inga uppgifter ännu.')).toBeVisible()
    await expect(page.getByTestId('log-output')).toContainText('[ERROR]')
    await expect(page.getByTestId('metric-errors')).not.toHaveText('0')
  })
})
