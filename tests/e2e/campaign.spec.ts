import { expect, test } from '@playwright/test'

test('creates, resolves, and restores a mobile campaign', async ({ page }) => {
  let gmCalls = 0
  await page.route('https://generativelanguage.googleapis.com/**', async (route) => {
    gmCalls++
    const response =
      gmCalls === 1
        ? {
            narrative: 'Die Tür zum Ardenwald steht offen. In den Ästen hängt noch der Atem des gestrigen Sturms.',
            suggestedActions: [
              {
                label: 'Schleiche zum Licht',
                check: {
                  skillId: 'schleichen',
                  label: 'Schleichen',
                  difficulty: 0,
                  risk: 'challenging',
                  narrativeReason: 'Das Licht bewegt sich.',
                },
              },
              { label: 'Rufe in den Wald', check: null },
            ],
          }
        : {
            narrative: 'Das lokale Würfelergebnis steht fest. Die Handlung bewegt sich weiter, ohne deine Regeln zu überschreiben.',
            suggestedActions: [
              { label: 'Untersuche den Pfad', check: null },
              { label: 'Ziehe dich zurück', check: null },
            ],
          }
    await new Promise((resolve) => setTimeout(resolve, 600))
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        candidates: [{
          content: { parts: [{ text: JSON.stringify(response) }] },
        }],
      }),
    })
  })

  await page.goto('./')
  await page.getByRole('button', { name: 'Anbietereinstellungen' }).click()
  await page.getByLabel('API-Schlüssel').fill('playwright-test-key')
  await page.getByRole('button', { name: 'Speichern' }).click()

  await page.getByLabel('Name deiner Figur').fill('Mira')
  await page.getByRole('button', { name: 'Kampagne beginnen' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Die Welt wird eröffnet' })).toBeVisible()

  await expect(page.getByText('Die Tür zum Ardenwald steht offen.')).toBeVisible()
  await page.getByRole('button', { name: /Schleiche zum Licht/ }).click()
  await expect(page.getByRole('heading', { name: 'Schleichen' })).toBeVisible()
  await page.getByRole('button', { name: 'Was wird geprüft?' }).click()
  await expect(page.getByText('3W20 gegen drei Eigenschaften')).toBeVisible()
  await expect(page.getByText('Talentwert 10', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Würfeln' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Der nächste Zug nimmt Gestalt an' })).toBeVisible()
  await expect(page.getByText('Das lokale Würfelergebnis steht fest.')).toBeVisible()
  await page.getByText('Ergebnis verstehen').last().click()
  await expect(page.locator('.result-details[open]').last()).toBeVisible()

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Deine Kampagnen' })).toBeVisible()
  await page.locator('.campaign-open').click()
  await expect(page.getByRole('heading', { name: 'Das offene Blatt' })).toBeVisible()
  await expect(page.getByText('Das lokale Würfelergebnis steht fest.')).toBeVisible()
})
