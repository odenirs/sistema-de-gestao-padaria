import { useEffect, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, ChevronDown, Package, Search, Inbox, X } from 'lucide-react'
import {
  useStore,
  statusNames,
  shortDate,
  money,
  itemCount,
  type Order,
  type Status,
} from './model'

export function Photo({ index }: { index: number | null }) {
  return (
    <span
      aria-hidden="true"
      className={'photo' + (index === null ? ' blank' : '')}
      style={
        index === null
          ? {}
          : { backgroundPosition: (index % 3) * 50 + '% ' + Math.floor(index / 3) * 50 + '%' }
      }
    >
      {index === null && <Package size={26} />}
    </span>
  )
}
export function Badge({ status }: { status: Status }) {
  return <span className={'badge ' + status}>{statusNames[status]}</span>
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <Inbox size={30} />
      {children}
    </div>
  )
}
export function SearchBox({
  q,
  set,
  placeholder,
}: {
  q: string
  set: (q: string) => void
  placeholder: string
}) {
  return (
    <div className="search">
      <Search size={17} />
      <input
        type="search"
        aria-label={placeholder}
        value={q}
        onChange={(e) => set(e.target.value)}
        placeholder={placeholder}
      />
      {q && (
        <button aria-label="Limpar busca" onClick={() => set('')}>
          <X size={16} />
        </button>
      )}
    </div>
  )
}
export function Select({
  label,
  value,
  onChange,
  children,
}: {
  label: string
  value: string | number
  onChange: (v: string) => void
  children: ReactNode
}) {
  return (
    <div className="select">
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
      <ChevronDown size={15} />
    </div>
  )
}
export function usePager<T>(rows: T[], reset: string, size = 12) {
  const [pos, setPos] = useState(0)
  useEffect(() => setPos(0), [reset])
  const pages = Math.ceil(rows.length / size)
  const page = Math.max(0, Math.min(pos, pages - 1))
  return {
    list: rows.slice(page * size, (page + 1) * size),
    footer: pages > 1 && (
      <div className="pager">
        <span>{rows.length.toLocaleString('pt-BR')} registros</span>
        <button aria-label="Página anterior" disabled={!page} onClick={() => setPos(page - 1)}>
          <ChevronLeft size={17} />
        </button>
        {page + 1} de {pages}
        <button
          aria-label="Próxima página"
          disabled={page === pages - 1}
          onClick={() => setPos(page + 1)}
        >
          <ChevronRight size={17} />
        </button>
      </div>
    ),
  }
}
export function OrderTable({ orders, recent = false }: { orders: Order[]; recent?: boolean }) {
  const { show, people, data } = useStore()
  if (!orders.length) return <Empty>Nenhum pedido encontrado.</Empty>
  return (
    <div className="scroll">
      <table className="orders">
        <thead>
          <tr>
            <th>Pedido</th>
            <th>Cliente</th>
            <th className="optional">Itens</th>
            <th>Total</th>
            <th>Status</th>
            <th className="optional">{recent ? 'Horário' : 'Data e hora'}</th>
            <th aria-label="Detalhes" />
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => {
            const count = itemCount(o)
            return (
              <tr key={o.id} onClick={() => show({ type: 'details', id: o.id })}>
                <td>
                  <button className="row-link">#{o.id}</button>
                </td>
                <td>{people.get(o.customer)?.name}</td>
                <td className="optional">
                  {count} {count === 1 ? 'item' : 'itens'}
                </td>
                <td className="bold">{money(o.total)}</td>
                <td>
                  <Badge status={o.status} />
                </td>
                <td className="optional muted">
                  {!recent || !o.created.startsWith(data.today) ? shortDate(o.created) + ' · ' : ''}
                  {o.created.slice(11, 16)}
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
  )
}
