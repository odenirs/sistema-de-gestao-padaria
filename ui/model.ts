import { createContext, useContext } from 'react'

export type Product = {
  id: number
  name: string
  category: string
  price: number
  stock: number
  reserved: number
  min: number
  photo: number | null
}
export type Customer = { id: number; name: string; phone: string }
export type Item = { product: number; qty: number; price: number }
export type Order = {
  id: number
  customer: number
  created: string
  delivered: string | null
  status: Status
  total: number
  items: Item[]
}
export type Move = { id: number; product: number; qty: number; date: string; source: string }
export type Data = {
  products: Product[]
  customers: Customer[]
  orders: Order[]
  moves: Move[]
  categories: string[]
  today: string
  demo: boolean
  result?: { token: string; ok: boolean; message: string }
}
export const statusNames = {
  recebido: 'Recebido',
  em_producao: 'Em produção',
  pronto: 'Pronto',
  entregue: 'Entregue',
  cancelado: 'Cancelado',
}
export type Status = keyof typeof statusNames
export const pages = {
  overview: 'Visão geral',
  orders: 'Pedidos',
  products: 'Produtos',
  stock: 'Estoque',
  customers: 'Clientes',
  reports: 'Relatórios',
}
export type Page = keyof typeof pages
export type Dialog = {
  type:
    | 'order'
    | 'product'
    | 'stock'
    | 'details'
    | 'alerts'
    | 'about'
    | 'reset'
    | 'cancel'
    | 'customer'
  id?: number
}
export type Command = { action: string; [key: string]: unknown }
export const Store = createContext<{
  data: Data
  goods: Map<number, Product>
  people: Map<number, Customer>
  low: Product[]
  pending: Order[]
  busy: boolean
  error: string
  show: (d: Dialog | null) => void
  go: (p: Page, filter?: string) => void
  send: (cmd: Command) => void
}>(null!)
export const useStore = () => useContext(Store)
const real = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const money = (v: number) => real.format(v / 100)
export const available = (p: Product) => p.stock - p.reserved
export const isLow = (p: Product) => available(p) <= p.min
export const normal = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
export const matches = (s: string, q: string) => normal(s).includes(normal(q))
export const shortDate = (s: string) => s.slice(0, 10).split('-').reverse().slice(0, 2).join('/')
export const day = (date: string, offset = 0) => {
  const d = new Date(date + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + offset)
  return d.toISOString().slice(0, 10)
}
export const longDate = (s: string) => {
  const label = new Date(s + 'T12:00:00').toLocaleDateString('pt-BR', { dateStyle: 'full' })
  return label[0].toUpperCase() + label.slice(1)
}
export const itemCount = (order: Order) => order.items.reduce((sum, i) => sum + i.qty, 0)
export function series(data: Data, n: number) {
  const days = Array.from({ length: n }, (_, i) => ({
    date: day(data.today, i - n + 1),
    tickets: 0,
    received: 0,
    revenue: 0,
    avg: 0,
    entries: 0,
    exits: 0,
  }))
  const lookup = new Map(days.map((d) => [d.date, d]))
  for (const o of data.orders) {
    const booked = lookup.get(o.created.slice(0, 10))
    if (booked) booked.received++
    const sold = o.delivered && lookup.get(o.delivered.slice(0, 10))
    if (sold) {
      sold.tickets++
      sold.revenue += o.total
      sold.avg = sold.revenue / sold.tickets
    }
  }
  for (const movement of data.moves) {
    const d = lookup.get(movement.date.slice(0, 10))
    if (d) {
      if (movement.qty > 0) d.entries += movement.qty
      else d.exits -= movement.qty
    }
  }
  return days
}
export function ranking(data: Data, n: number) {
  const from = day(data.today, 1 - n)
  const products = new Map(data.products.map((p) => [p.id, { ...p, count: 0, value: 0 }]))
  for (const o of data.orders) {
    if (!o.delivered || o.delivered < from || o.delivered.slice(0, 10) > data.today) continue
    for (const item of o.items) {
      const p = products.get(item.product)!
      p.count += item.qty
      p.value += item.qty * item.price
    }
  }
  return [...products.values()].filter((p) => p.count).sort((a, b) => b.count - a.count)
}
export function download(name: string, rows: (string | number)[][]) {
  const csv = rows
    .map((row) =>
      row
        .map((x) => {
          const safe = typeof x === 'string' && /^[=+@\-\t\r]/.test(x) ? "'" + x : String(x)
          return '"' + safe.replaceAll('"', '""') + '"'
        })
        .join(';'),
    )
    .join('\r\n')
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name + '.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
