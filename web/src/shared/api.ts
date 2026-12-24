import type { components } from './api-types'

export type Health = components['schemas']['HealthOut']
export type SharedReport = components['schemas']['SharedReport']
export type Metric = components['schemas']['MetricOut']

export class ApiError extends Error {
  constructor(readonly code: string) {
    super(code)
  }
}

export async function fetchHealth(): Promise<Health> {
  const response = await fetch('/health')
  // 503 ham HealthOut qaytaradi; proksi xatosi esa JSON emas
  if (!response.ok && response.status !== 503) throw new Error(`HTTP ${response.status}`)
  return response.json()
}

export async function openSharedReport(token: string): Promise<SharedReport> {
  const response = await fetch('/api/v1/shared/open', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  })
  if (response.ok) return response.json()
  const body = await response.json().catch(() => null)
  throw new ApiError(body?.code ?? 'network')
}
