import { useQuery } from '@tanstack/react-query'
import { fetchHealth } from './api'

function Row({ label, ok, text }: { label: string; ok: boolean; text: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd className={ok ? 'ok' : 'bad'}>
        <span aria-hidden="true">{ok ? '✓ ' : '✕ '}</span>
        {text}
      </dd>
    </div>
  )
}

export function StatusPage() {
  const { data, isPending, isError, isFetching, refetch } = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
    retry: false,
  })
  const databaseUp = data?.database === 'up'

  return (
    <>
      <header className="brand">Соғлом ҳаёт 30+</header>
      <main className="page">
        <h1>Тизим ҳолати</h1>
        <div aria-live="polite">
          {isPending && <p>Юкланмоқда…</p>}
          {isError && <p className="bad" role="alert">Сервер билан алоқа йўқ</p>}
          {data && !isError && (
            <dl className="card">
              <Row label="Сервер" ok text="Ишлаяпти" />
              <Row label="Маълумотлар базаси" ok={databaseUp} text={databaseUp ? 'Ишлаяпти' : 'Уланмаган'} />
              <div>
                <dt>Муҳит</dt>
                <dd>{data.environment === 'prod' ? 'Ишчи' : 'Синов (dev)'}</dd>
              </div>
            </dl>
          )}
        </div>
        <button onClick={() => refetch()} disabled={isFetching}>
          Қайта текшириш
        </button>
      </main>
    </>
  )
}
