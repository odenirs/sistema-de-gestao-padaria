import { useState, useId, type CSSProperties } from 'react'
import {
  Wallet,
  ShoppingBag,
  ReceiptText,
  PackageOpen,
  ArrowUpRight,
  ArrowDownRight,
  ArrowRight,
  Download,
  type LucideIcon,
} from 'lucide-react'
import {
  useStore,
  series,
  ranking,
  shortDate,
  money,
  download,
  day,
  statusNames,
  type Status,
} from './model'
import { Photo, Empty, OrderTable, Select, Badge } from './shared'

const colors = ['#c95a29', '#438469', '#7962af', '#c28725']
function curve(y: number[], w: number) {
  const step = w / (y.length - 1)
  // Hermite cúbica com tangente horizontal nos extremos locais.
  const slope = y.map((v, i) => {
    if (i === 0) return y[1] - v
    if (i === y.length - 1) return v - y[i - 1]
    const a = v - y[i - 1],
      b = y[i + 1] - v
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  })
  return y
    .slice(1)
    .reduce(
      (path, v, i) =>
        path +
        ' C' +
        (i + 1 / 3) * step +
        ',' +
        (y[i] + slope[i] / 3) +
        ' ' +
        (i + 2 / 3) * step +
        ',' +
        (v - slope[i + 1] / 3) +
        ' ' +
        (i + 1) * step +
        ',' +
        v,
      'M0,' + y[0],
    )
}
function Spark({ values, color }: { values: number[]; color: string }) {
  const id = useId()
  const min = Math.min(...values),
    range = Math.max(1, Math.max(...values) - min)
  const line = curve(
    values.map((v) => 31 - ((v - min) * 27) / range),
    90,
  )
  return (
    <svg aria-hidden="true" className="spark" viewBox="0 0 90 40">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={color} stopOpacity=".21" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={line + ' L90 40 H0Z'} fill={'url(#' + id + ')'} />
      <path d={line} stroke={color} fill="none" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}
function Metric({
  label,
  Icon,
  values,
  idx,
  currency = false,
}: {
  label: string
  Icon: LucideIcon
  values: number[]
  idx: number
  currency?: boolean
}) {
  const prev = values.at(-2)!,
    value = values.at(-1)!,
    change = prev ? ((value - prev) / prev) * 100 : 0
  const Dir = change >= 0 ? ArrowUpRight : ArrowDownRight
  return (
    <article className="card metric" style={{ '--color': colors[idx] } as CSSProperties}>
      <div className="metric-label">
        <span>
          <Icon size={19} />
        </span>
        {label}
      </div>
      <strong>{currency ? money(value) : value}</strong>
      <div className="compare">
        {prev > 0 ? (
          <>
            <b className={change < 0 ? 'down' : ''}>
              <Dir size={14} />
              {Math.abs(change).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%
            </b>
            vs. ontem
          </>
        ) : (
          'Sem base ontem'
        )}
      </div>
      <Spark values={values} color={colors[idx]} />
    </article>
  )
}
function Metrics() {
  const { data, low, go } = useStore()
  const days = series(data, 12)
  return (
    <div className="metrics">
      <Metric
        label="Faturamento hoje"
        Icon={Wallet}
        values={days.map((d) => d.revenue)}
        idx={0}
        currency
      />
      <Metric
        label="Pedidos hoje"
        Icon={ShoppingBag}
        values={days.map((d) => d.received)}
        idx={1}
      />
      <Metric
        label="Ticket médio"
        Icon={ReceiptText}
        values={days.map((d) => d.avg)}
        idx={2}
        currency
      />
      <article className="card metric" style={{ '--color': colors[3] } as CSSProperties}>
        <div className="metric-label">
          <span>
            <PackageOpen size={20} />
          </span>
          Estoque baixo
        </div>
        <strong>
          {low.length} <span>{low.length === 1 ? 'produto' : 'produtos'}</span>
        </strong>
        <button className="link" onClick={() => go('stock', low.length ? 'low' : '')}>
          Ver estoque <ArrowRight size={14} />
        </button>
      </article>
    </div>
  )
}

function Period({ n, set }: { n: number; set: (n: number) => void }) {
  return (
    <Select label="Período" value={n} onChange={(s) => set(+s)}>
      {[7, 14, 30].map((v) => (
        <option key={v} value={v}>
          Últimos {v} dias
        </option>
      ))}
    </Select>
  )
}
function Chart({ n, set }: { n: number; set: (n: number) => void }) {
  const { data } = useStore()
  const [hover, setHover] = useState<number | null>(null)
  const id = useId()
  const all = series(data, n * 2),
    now = all.slice(n),
    before = all.slice(0, n)
  const max = Math.max(400, ...all.map((d) => d.revenue))
  const step = 10 ** Math.floor(Math.log10(max / 4))
  const top = Math.ceil(max / 4 / step) * step * 4
  const x = (i: number) => (i / (n - 1)) * 100 + '%'
  const positions = (days: typeof all) => days.map((d) => 200 - (200 * d.revenue) / top)
  const points = positions(now),
    line = curve(points, 600)
  const i = hover !== null && hover < n ? hover : null
  return (
    <section className="card chart">
      <div className="card-head">
        <h2>Faturamento</h2>
        <Period
          n={n}
          set={(v) => {
            setHover(null)
            set(v)
          }}
        />
      </div>
      <div className="legend">
        <span>Período atual</span>
        <span>Período anterior</span>
      </div>
      <div className="graph">
        {[0, 1, 2, 3, 4].map((k) => (
          <div className="tick" key={k} style={{ top: k * 25 + '%' }}>
            <span>R$ {(((4 - k) * top) / 400).toLocaleString('pt-BR')}</span>
          </div>
        ))}
        <svg
          viewBox="0 0 600 200"
          preserveAspectRatio="none"
          role="img"
          aria-label={
            'Faturamento dos últimos ' +
            n +
            ' dias. ' +
            now.map((d) => shortDate(d.date) + ' ' + money(d.revenue)).join(', ')
          }
        >
          <defs>
            <linearGradient id={id} x2="0" y2="1">
              <stop stopColor="#ec8548" stopOpacity=".31" />
              <stop offset="1" stopColor="#f6a567" stopOpacity=".025" />
            </linearGradient>
          </defs>
          <path d={line + ' L600 200 H0Z'} fill={'url(#' + id + ')'} />
          <path
            d={curve(positions(before), 600)}
            stroke="#b9aea2"
            strokeDasharray="5 6"
            strokeWidth="2"
          />
          <path d={line} stroke="#cc5825" strokeWidth="3" />
        </svg>
        {now.map((d, j) => (
          <div key={d.date}>
            {Math.round((Math.round((j * 6) / (n - 1)) * (n - 1)) / 6) === j && (
              <span className="xlabel" style={{ left: x(j) }}>
                {shortDate(d.date)}
              </span>
            )}
            {(n === 7 || j === n - 1 || j === i) && (
              <span
                className={'point ' + (i === j ? 'selected' : '')}
                style={{ left: x(j), top: points[j] / 2 + '%' }}
              />
            )}
            <button
              className="hit"
              aria-label={shortDate(d.date) + ' ' + money(d.revenue)}
              style={{ left: x(j), width: x(1) }}
              onFocus={() => setHover(j)}
              onBlur={() => setHover(null)}
              onMouseEnter={() => setHover(j)}
              onMouseLeave={() => setHover(null)}
              onClick={() => setHover(j)}
            />
          </div>
        ))}
        {i !== null && (
          <div className={'tooltip ' + (i >= n / 2 ? 'flip' : '')} style={{ left: x(i) }}>
            <div>
              {shortDate(now[i].date)}
              <b>{money(now[i].revenue)}</b>
            </div>
            <div>
              {shortDate(before[i].date)}
              <b>{money(before[i].revenue)}</b>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
function Best({ n }: { n: number }) {
  const { data, go } = useStore()
  const top = ranking(data, n).slice(0, 5)
  return (
    <section className="card best">
      <div className="card-head">
        <h2>Mais vendidos</h2>
        <button className="link" onClick={() => go('reports', String(n))}>
          Ver todos <ArrowRight size={14} />
        </button>
      </div>
      {!top.length && <Empty>Sem entregas no período.</Empty>}
      <div className="ranking">
        {top.map((p) => (
          <div className="rank" key={p.id}>
            <div className="thumb">
              <Photo index={p.photo} />
            </div>
            <div className="bar-area">
              <div>
                <span>{p.name}</span>
                <b>
                  {p.count.toLocaleString('pt-BR')} <small>un.</small>
                </b>
              </div>
              <div className="track">
                <div style={{ width: (p.count / top[0].count) * 100 + '%' }} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
export function Dashboard() {
  const { data, go } = useStore()
  const [n, set] = useState(7)
  return (
    <div className="stack">
      <Metrics />
      <div className="analysis">
        <Chart n={n} set={set} />
        <Best n={n} />
      </div>
      <section className="card">
        <div className="card-head">
          <h2>Pedidos recentes</h2>
          <button onClick={() => go('orders')} className="link">
            Ver todos <ArrowRight size={15} />
          </button>
        </div>
        <OrderTable orders={data.orders.slice(0, 5)} recent />
      </section>
    </div>
  )
}
const decimal = (v: number) => (v / 100).toFixed(2).replace('.', ',')
export function Reports({ period }: { period: string }) {
  const { data } = useStore()
  const [n, set] = useState(Number(period) || 7)
  const top = ranking(data, n)
  const days = series(data, n)
  const total = days.reduce((a, d) => a + d.revenue, 0)
  const count = days.reduce((a, d) => a + d.tickets, 0)
  const from = day(data.today, 1 - n)
  const file = () =>
    download('vendas-' + from + '-' + data.today, [
      [
        'Data',
        'Pedidos recebidos',
        'Entregues',
        'Faturamento (R$)',
        'Ticket médio (R$)',
        'Entradas (un.)',
        'Saídas (un.)',
      ],
      ...days.map((d) => [
        d.date,
        d.received,
        d.tickets,
        decimal(d.revenue),
        decimal(d.avg),
        d.entries,
        d.exits,
      ]),
      [],
      ['Produto', 'Unidades vendidas', 'Faturamento (R$)'],
      ...top.map((p) => [p.name, p.count, decimal(p.value)]),
    ])
  return (
    <div className="stack">
      <div className="tools">
        <b>
          De {shortDate(from)} a {shortDate(data.today)}
        </b>
        <Period n={n} set={set} />
        <button className="outline" onClick={file}>
          <Download size={17} />
          Exportar CSV
        </button>
      </div>
      <div className="summary">
        {[
          ['Faturamento', money(total)],
          ['Pedidos entregues', count],
          ['Ticket médio', money(count ? total / count : 0)],
        ].map(([k, v]) => (
          <div className="card" key={k}>
            {k}
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <section className="card">
        <div className="card-head">
          <h2>Vendas por produto</h2>
        </div>
        {top.length ? (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Produto</th>
                  <th>Unidades</th>
                  <th>Receita</th>
                  <th>Participação</th>
                </tr>
              </thead>
              <tbody>
                {top.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="inline">
                        <Photo index={p.photo} />
                        {p.name}
                      </div>
                    </td>
                    <td>{p.count}</td>
                    <td>{money(p.value)}</td>
                    <td>{total ? ((p.value / total) * 100).toFixed(1).replace('.', ',') : 0}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>Sem vendas no período.</Empty>
        )}
      </section>
      <div className="analysis">
        <Chart n={n} set={set} />
        <section className="card best">
          <div className="card-head">
            <h2>Pedidos por status</h2>
          </div>
          <div className="ranking">
            {(Object.keys(statusNames) as Status[]).map((s) => (
              <div className="between" key={s}>
                <Badge status={s} />
                <b>
                  {
                    data.orders.filter(
                      (o) =>
                        o.created >= from && o.created.slice(0, 10) <= data.today && o.status === s,
                    ).length
                  }
                </b>
              </div>
            ))}
          </div>
          <div className="footnote">Situação atual dos pedidos recebidos no período.</div>
        </section>
      </div>
      <section className="card">
        <div className="card-head">
          <h2>Movimento diário</h2>
        </div>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Dia</th>
                <th>Recebidos</th>
                <th>Entregues</th>
                <th>Faturamento</th>
                <th>Ticket médio</th>
                <th>Entradas (un.)</th>
                <th>Saídas (un.)</th>
              </tr>
            </thead>
            <tbody>
              {days.reverse().map((d) => (
                <tr key={d.date}>
                  <td>{shortDate(d.date)}</td>
                  <td>{d.received}</td>
                  <td>{d.tickets}</td>
                  <td>{money(d.revenue)}</td>
                  <td>{money(d.avg)}</td>
                  <td>{d.entries}</td>
                  <td>{d.exits}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
