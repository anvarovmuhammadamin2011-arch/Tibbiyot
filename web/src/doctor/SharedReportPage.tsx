import { useQuery } from '@tanstack/react-query'
import { ApiError, openSharedReport, type Metric } from '../shared/api'

const SECTIONS = [
  { type: 'glucose', title: 'Глюкоза, ммоль/л' },
  { type: 'bp', title: 'Қон босими, мм сим. уст.' },
  { type: 'weight', title: 'Вазн, кг' },
  { type: 'waist', title: 'Бел айланаси, см' },
]
const STATUS: Record<string, { icon: string; text: string }> = {
  green: { icon: '✓', text: 'Меъёр' },
  yellow: { icon: '!', text: 'Эътибор' },
  red: { icon: '▲', text: 'Хавф сигнали' },
  gray: { icon: '–', text: 'Маълумот етарли эмас' },
}
const CONTEXT: Record<string, string> = { fasting: 'оч қоринга', after_meal: 'овқатдан 2 соат сўнг' }

const zone = 'Asia/Tashkent'
const day = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeZone: zone })
const moment = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeStyle: 'short', timeZone: zone })

function describe(metric: Metric): [value: string, note: string] {
  switch (metric.metric_type) {
    case 'bp':
      return [`${metric.val_primary}/${metric.val_secondary}`, metric.pulse ? `пульс ${metric.pulse}` : '—']
    case 'glucose':
      return [metric.val_primary.toFixed(1), CONTEXT[metric.meal_context ?? ''] ?? '—']
    case 'weight': {
      const height = metric.val_secondary
      return [String(metric.val_primary), height ? `ТВИ ${(metric.val_primary / (height / 100) ** 2).toFixed(1)}` : '—']
    }
    default:
      return [String(metric.val_primary), '—']
  }
}

function Section({ title, rows }: { title: string; rows: Metric[] }) {
  return (
    <section>
      <h2>{title}</h2>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Сана ва вақт</th>
              <th scope="col">Қиймат</th>
              <th scope="col">Ҳолат</th>
              <th scope="col">Изоҳ</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((metric) => {
              const [value, note] = describe(metric)
              const status = STATUS[metric.traffic_status] ?? STATUS.gray!
              return (
                <tr key={metric.id}>
                  <td>{moment.format(new Date(metric.client_timestamp))}</td>
                  <td><strong>{value}</strong></td>
                  <td className={`status-${metric.traffic_status}`}>
                    <span aria-hidden="true">{status.icon} </span>
                    {status.text}
                  </td>
                  <td>
                    {note}
                    {metric.note && <div className="muted">{metric.note}</div>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export function SharedReportPage({ token }: { token: string }) {
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ['shared', token],
    queryFn: () => openSharedReport(token),
    enabled: token !== '',
    retry: false,
    // Har ochilish bemorga ko'rinadigan hisoblagichni oshiradi, fokus uni oshirmasin
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
  const closed = token === '' || (error instanceof ApiError && ['share_unavailable', 'validation_error'].includes(error.code))

  return (
    <>
      <header className="brand">Соғлом ҳаёт 30+</header>
      <main className="page wide">
        <h1>Улашилган саломатлик ҳисоботи</h1>
        {closed ? (
          <p role="alert">Ҳавола ёпилган ёки муддати тугаган. Бемордан янги ҳавола сўранг.</p>
        ) : isPending ? (
          <p>Юкланмоқда…</p>
        ) : error ? (
          <>
            <p className="bad" role="alert">Сервер билан алоқа йўқ</p>
            <button onClick={() => refetch()}>Қайта уриниш</button>
          </>
        ) : (
          <>
            <dl className="card">
              <div><dt>Бемор</dt><dd>{data.full_name ?? '—'}</dd></div>
              <div><dt>Туғилган йили</dt><dd>{data.birth_year ?? '—'}</dd></div>
              <div><dt>Бўйи</dt><dd>{data.height_cm ? `${data.height_cm} см` : '—'}</dd></div>
              <div>
                <dt>Давр</dt>
                <dd>{day.format(new Date(data.period_start))} – {day.format(new Date(data.period_end))}</dd>
              </div>
              <div><dt>Ҳавола амал қилади</dt><dd>{moment.format(new Date(data.expires_at))} гача</dd></div>
            </dl>
            {data.metrics.length === 0 && <p>Бу даврда ўлчов киритилмаган.</p>}
            {SECTIONS.map(({ type, title }) => {
              const rows = data.metrics.filter((metric) => metric.metric_type === type)
              return rows.length > 0 && <Section key={type} title={title} rows={rows} />
            })}
            <p className="muted">{data.disclaimer}</p>
          </>
        )}
      </main>
    </>
  )
}
