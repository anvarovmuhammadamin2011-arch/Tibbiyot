import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { SharedReportPage } from './SharedReportPage'

const metric = {
  id: '1', version: 1, updated_at: '', deleted_at: null, metric_type: 'weight', val_primary: 70, val_secondary: 165,
  pulse: null, meal_context: null, note: null, traffic_status: 'yellow', is_urgent: false, message_key: '',
  rule_version: '1.0.0', source: 'manual', client_timestamp: '2026-01-01T19:30:00Z', server_synced_at: '',
}
const report = {
  full_name: 'Дилором Каримова', birth_year: 1981, gender: 'female', height_cm: 165, disclaimer: 'огоҳлантириш',
  period_start: '2025-12-03T00:00:00Z', period_end: '2026-01-02T00:00:00Z', expires_at: '2026-01-03T00:00:00Z',
  metrics: [metric, { ...metric, id: '2', metric_type: 'bp', val_primary: 182, val_secondary: 95, traffic_status: 'red' }],
}

function open(token: string, status: number, body: unknown) {
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => new Response(JSON.stringify(body), { status }))
  vi.stubGlobal('fetch', fetch)
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SharedReportPage token={token} />
    </QueryClientProvider>,
  )
  return fetch
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('hisobot jadvali Toshkent vaqti va matnli status bilan chiqadi', async () => {
  const fetch = open('sirli-token', 200, report)
  expect(await screen.findByText('Дилором Каримова')).toBeTruthy()
  expect(screen.getByText('182/95')).toBeTruthy()
  expect(screen.getByText('ТВИ 25.7')).toBeTruthy()
  expect(screen.getByText('Хавф сигнали')).toBeTruthy()
  expect(screen.getAllByText(/02\.01\.2026, 00:30/)).toHaveLength(2)
  expect(fetch.mock.calls[0]![0]).not.toContain('sirli-token')
})

test('yopilgan havola tushuntiriladi', async () => {
  open('eski', 404, { code: 'share_unavailable' })
  expect((await screen.findByRole('alert')).textContent).toContain('муддати тугаган')
})

test('tokensiz sahifa serverga murojaat qilmaydi', () => {
  const fetch = open('', 200, report)
  expect(screen.getByRole('alert').textContent).toContain('Ҳавола ёпилган')
  expect(fetch).not.toHaveBeenCalled()
})
