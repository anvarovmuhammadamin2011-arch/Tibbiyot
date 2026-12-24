import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { StatusPage } from './StatusPage'

const reply = (status: number, database: string) =>
  new Response(JSON.stringify({ status: 'x', database, environment: 'dev' }), { status })

function open() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StatusPage />
    </QueryClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('sogʻlom server koʻrsatiladi', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => reply(200, 'up')))
  open()
  expect(await screen.findAllByText('Ишлаяпти')).toHaveLength(2)
})

test('baza uzilsa bildiriladi', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => reply(503, 'down')))
  open()
  expect(await screen.findByText('Уланмаган')).toBeTruthy()
})

test('server yoʻq boʻlsa xato chiqadi va qayta urinish ishlaydi', async () => {
  const fetch = vi.fn().mockResolvedValueOnce(new Response('', { status: 500 })).mockResolvedValue(reply(200, 'up'))
  vi.stubGlobal('fetch', fetch)
  open()
  expect(await screen.findByRole('alert')).toBeTruthy()
  fireEvent.click(screen.getByRole('button'))
  expect(await screen.findAllByText('Ишлаяпти')).toHaveLength(2)
})
