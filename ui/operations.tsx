import { useState } from 'react'
import { Columns3, List, Pencil, Plus, ChevronRight } from 'lucide-react'
import {
  useStore,
  money,
  matches,
  itemCount,
  statusNames,
  shortDate,
  available,
  isLow,
  type Status,
} from './model'
import { OrderTable, Photo, SearchBox, Select, Empty, usePager, Badge } from './shared'

export function Orders({ filter }: { filter: string }) {
  const { data, people, show, pending, goods } = useStore()
  const [q, set] = useState('')
  const [status, choose] = useState(filter)
  const [board, view] = useState(false)
  const filtered = data.orders.filter((o) =>
    matches('#' + o.id + ' ' + people.get(o.customer)?.name, q),
  )
  const orders = filtered.filter(
    (o) => !status || o.status === status || (status === 'open' && pending.includes(o)),
  )
  const { list, footer } = usePager(orders, q + status)
  return (
    <div className="stack">
      <div className="tools">
        <SearchBox q={q} set={set} placeholder="Buscar pedido ou cliente" />
        {!board && (
          <Select value={status} onChange={choose} label="Filtrar status">
            <option value="">Todos os status</option>
            <option value="open">Em aberto ({pending.length})</option>
            {Object.entries(statusNames).map(([s, label]) => (
              <option key={s} value={s}>
                {label}
              </option>
            ))}
          </Select>
        )}
        <div className="tabs">
          <button aria-pressed={!board} onClick={() => view(false)}>
            <List size={17} />
            Lista
          </button>
          <button aria-pressed={board} onClick={() => view(true)}>
            <Columns3 size={17} />
            Produção
          </button>
        </div>
      </div>
      {board ? (
        <div className="board">
          {(['recebido', 'em_producao', 'pronto'] as Status[]).map((s) => {
            const group = filtered.filter((o) => o.status === s).reverse()
            return (
              <section key={s}>
                <div className="between">
                  <Badge status={s} />
                  <b>{group.length}</b>
                </div>
                {group.map((o) => (
                  <button
                    key={o.id}
                    className="card ticket"
                    onClick={() => show({ type: 'details', id: o.id })}
                  >
                    <div className="between">
                      <b>#{o.id}</b>
                      <span>
                        {shortDate(o.created)} · {o.created.slice(11, 16)}
                      </span>
                    </div>
                    <strong>{people.get(o.customer)?.name}</strong>
                    {o.items.map((i) => (
                      <span key={i.product}>
                        {i.qty} × {goods.get(i.product)?.name}
                      </span>
                    ))}
                    <div className="between">
                      <span>{itemCount(o)} un.</span>
                      <b>{money(o.total)}</b>
                    </div>
                  </button>
                ))}
                {!group.length && <Empty>Sem pedidos</Empty>}
              </section>
            )
          })}
        </div>
      ) : (
        <section className="card">
          <OrderTable orders={list} />
          {footer}
        </section>
      )}
    </div>
  )
}

export function Products() {
  const { data, show } = useStore()
  const [q, set] = useState('')
  const [cat, choose] = useState('')
  const products = data.products.filter((p) => matches(p.name, q) && (!cat || p.category === cat))
  return (
    <div className="stack">
      <div className="tools">
        <SearchBox q={q} set={set} placeholder="Buscar produto" />
        <Select label="Categoria" value={cat} onChange={choose}>
          <option value="">Todas as categorias</option>
          {data.categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
      </div>
      <div className="catalog">
        {products.map((p) => (
          <button
            key={p.id}
            className="card product"
            onClick={() => show({ type: 'product', id: p.id })}
          >
            <div className="between">
              {p.category}
              <Pencil size={16} />
            </div>
            <Photo index={p.photo} />
            <strong>{p.name}</strong>
            <div className="between">
              <b>{money(p.price)}</b>
              <span className={isLow(p) ? 'warning' : ''}>{available(p)} disp.</span>
            </div>
          </button>
        ))}
      </div>
      {!products.length && <Empty>Nenhum produto encontrado.</Empty>}
    </div>
  )
}

export function Stock({ filter }: { filter: string }) {
  const { data, goods, show, low } = useStore()
  const [q, set] = useState('')
  const [only, select] = useState(filter === 'low')
  const [history, view] = useState(false)
  const products = (only ? low : data.products).filter((p) => matches(p.name, q))
  const filtered = data.moves.filter((m) => matches(goods.get(m.product)?.name + ' ' + m.source, q))
  const { list, footer } = usePager(filtered, q)
  return (
    <div className="stack">
      <div className="tools">
        <SearchBox
          q={q}
          set={set}
          placeholder={history ? 'Buscar produto ou origem' : 'Buscar produto'}
        />
        {!history && (
          <Select
            label="Nível de estoque"
            value={only ? 'low' : ''}
            onChange={(v) => select(v === 'low')}
          >
            <option value="">Todos os níveis</option>
            <option value="low">Estoque baixo ({low.length})</option>
          </Select>
        )}
        <div className="tabs">
          <button aria-pressed={!history} onClick={() => view(false)}>
            Saldos
          </button>
          <button aria-pressed={history} onClick={() => view(true)}>
            Histórico
          </button>
        </div>
      </div>
      {history ? (
        <section className="card">
          {list.length ? (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Data e hora</th>
                    <th>Produto</th>
                    <th>Quantidade</th>
                    <th>Origem</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((m) => (
                    <tr key={m.id}>
                      <td>
                        {m.date.slice(0, 10).split('-').reverse().join('/')} ·{' '}
                        {m.date.slice(11, 16)}
                      </td>
                      <td>{goods.get(m.product)?.name}</td>
                      <td>
                        <b className={m.qty < 0 ? 'warning' : 'good'}>
                          {m.qty > 0 ? '+' : ''}
                          {m.qty}
                        </b>
                      </td>
                      <td>{m.source}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>Nenhuma movimentação.</Empty>
          )}
          {footer}
        </section>
      ) : (
        <section className="card">
          <div className="card-head">
            <h2>Saldo dos produtos</h2>
          </div>
          {products.length ? (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Produto</th>
                    <th>Em estoque</th>
                    <th>Reservado</th>
                    <th>Disponível</th>
                    <th>Mínimo</th>
                    <th>Reposição</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id} onClick={() => show({ type: 'stock', id: p.id })}>
                      <td>
                        <div className="inline">
                          <Photo index={p.photo} />
                          {p.name}
                        </div>
                      </td>
                      <td>{p.stock}</td>
                      <td>{p.reserved}</td>
                      <td>
                        <span className={'badge ' + (isLow(p) ? 'cancelado' : 'entregue')}>
                          {available(p)} un.
                        </span>
                      </td>
                      <td>{p.min}</td>
                      <td>
                        <button className="link">
                          <Plus size={15} />
                          Entrada
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>Nenhum produto com esse filtro.</Empty>
          )}
          <div className="footnote">
            O saldo disponível desconta as reservas de pedidos em aberto. O alerta aparece quando
            esse saldo atinge o mínimo.
          </div>
        </section>
      )}
    </div>
  )
}

export function Customers() {
  const { data, show } = useStore()
  const [q, set] = useState('')
  const { list, footer } = usePager(
    data.customers.filter((c) => matches(c.name + ' ' + c.phone, q)),
    q,
  )
  return (
    <div className="stack">
      <SearchBox q={q} set={set} placeholder="Buscar nome ou telefone" />
      <section className="card">
        {list.length ? (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Telefone</th>
                  <th>Pedidos</th>
                  <th>Total em entregas</th>
                  <th>Último pedido</th>
                  <th aria-label="Detalhes" />
                </tr>
              </thead>
              <tbody>
                {list.map((c) => {
                  const orders = data.orders.filter((o) => o.customer === c.id)
                  return (
                    <tr key={c.id} onClick={() => show({ type: 'customer', id: c.id })}>
                      <td>
                        <button className="row-link">{c.name}</button>
                      </td>
                      <td>{c.phone || '—'}</td>
                      <td>{orders.length}</td>
                      <td>{money(orders.reduce((a, o) => a + (o.delivered ? o.total : 0), 0))}</td>
                      <td>
                        {orders.length
                          ? orders[0].created.slice(0, 10).split('-').reverse().join('/')
                          : '—'}
                      </td>
                      <td>
                        <ChevronRight size={16} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>Nenhum cliente encontrado.</Empty>
        )}
        {footer}
      </section>
    </div>
  )
}
