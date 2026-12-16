import { expect, test } from '@playwright/test'

const spacesUrl = 'https://api.example.test/shared-spaces'

test('opens the luggage page in English', async ({ page }) => {
  const pending = page.waitForRequest(spacesUrl)

  await page.goto('/stay/luggage')

  const request = await pending

  expect(request.headers()['accept-language']).toBe('en')
  await expect(page.getByRole('heading', { name: 'Luggage room' })).toBeVisible()
})
