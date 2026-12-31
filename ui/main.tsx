import { useState, useEffect, useRef, useMemo } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import {
  LayoutDashboard,
  ClipboardList,
  Package,
  Users,
  ChartNoAxesCombined,
  Bell,
  Plus,
  Menu,
  X,
  Croissant,
  CalendarDays,
  Warehouse,
  FlaskConical,
  CircleHelp,
  MoreHorizontal,
  Check,
  Store as Shop,
} from 'lucide-react'
import {
  Store,
  pages,
  longDate,
  isLow,
  type Page,
  type Data,
  type Dialog,
  type Command,
} from './model'
import { Dashboard, Reports } from './overview'
import { Orders, Products, Stock, Customers } from './operations'
import { Modal } from './modal'
import './style.css'
import font from '@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2'

const face = new FontFace('Padaria Manrope', 'url(' + font + ')', { weight: '200 800' })
document.fonts.add(face)
void face.load()

type Component = {
  parentElement: ShadowRoot
  data: Data
  setTriggerValue: (k: string, cmd: Command) => void
}
const icons = {
  overview: LayoutDashboard,
  orders: ClipboardList,
  products: Package,
  stock: Warehouse,
  customers: Users,
  reports: ChartNoAxesCombined,
}
const actions = {
  overview: 'order',
  orders: 'order',
  products: 'product',
  stock: 'stock',
  customers: 'order',
  reports: 'order',
} as const
const captions = { order: 'Novo pedido', product: 'Novo produto', stock: 'Registrar entrada' }

function App({ data, setTriggerValue }: Component) {
  const [page, setPage] = useState<Page>('overview')
  const [filter, setFilter] = useState('')
  const [orderView, setOrderView] = useState(0)
  const [menu, setMenu] = useState(false)
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')
  const [token, setToken] = useState('')
  const viewport = useRef<HTMLElement>(null)
  const sending = useRef(false)
  const goods = useMemo(() => new Map(data.products.map((p) => [p.id, p])), [data.products])
  const people = useMemo(() => new Map(data.customers.map((c) => [c.id, c])), [data.customers])
  const low = data.products.filter(isLow)
  const pending = data.orders.filter((o) => !['entregue', 'cancelado'].includes(o.status))
  function show(d: Dialog | null) {
    if (sending.current) return
    setError('')
    setMenu(false)
    setDialog(d)
  }
  function go(p: Page, f = '') {
    show(null)
    setFilter(f)
    setPage(p)
    viewport.current?.scrollTo(0, 0)
  }
  function send(cmd: Command) {
    if (sending.current) return
    const key = Date.now().toString(36) + Math.random().toString(36).slice(2)
    sending.current = true
    setToken(key)
    setError('')
    setTriggerValue('command', { ...cmd, token: key })
  }
  useEffect(() => {
    const r = data.result
    if (!r || r.token !== token) return
    sending.current = false
    setToken('')
    if (!r.ok) {
      setError(r.message)
      return
    }
    setToast(r.message)
    if (dialog?.type === 'order') {
      setOrderView((v) => v + 1)
      go('orders')
    } else if (dialog?.type === 'reset') go('overview')
    else show(null)
  }, [data.result, token])
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(''), 3500)
    return () => clearTimeout(id)
  }, [toast])
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(false)
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [])
  const action = actions[page]
  const link = (p: Page) => {
    const Icon = icons[p]
    return (
      <button key={p} aria-current={page === p ? 'page' : undefined} onClick={() => go(p)}>
        <Icon />
        {pages[p]}
        {p === 'orders' && !!pending.length && <span className="count">{pending.length}</span>}
      </button>
    )
  }
  return (
    <Store.Provider
      value={{ data, goods, people, low, pending, busy: !!token, error, show, go, send }}
    >
      <div className="shell" lang="pt-BR">
        {menu && (
          <button className="scrim" aria-label="Fechar menu" onClick={() => setMenu(false)} />
        )}
        <aside className={menu ? 'open' : ''}>
          <button className="brand" onClick={() => go('overview')}>
            <span className="emblem">
              <Croissant size={29} strokeWidth={1.7} />
            </span>
            <span>
              Café em Família<small>Padaria</small>
            </span>
          </button>
          <nav>
            <div className="group">Menu principal</div>
            {link('overview')}
            {link('orders')}
            {link('products')}
            {link('stock')}
            {link('customers')}
            <div className="group">Análise</div>
            {link('reports')}
          </nav>
          <div className="side-end">
            <div className="shop" aria-hidden="true" />
            <button onClick={() => show({ type: 'about' })} className="demo">
              {data.demo ? <FlaskConical /> : <Shop />}
              <span>
                {data.demo ? 'Modo demonstração' : 'Banco local'}
                <small>{data.demo ? 'Dados fictícios' : 'Dados persistentes'}</small>
              </span>
              <MoreHorizontal size={17} />
            </button>
          </div>
        </aside>
        <main ref={viewport}>
          <div className="content">
            <header>
              <button
                className="mobile circle"
                aria-label="Abrir menu"
                onClick={() => setMenu(true)}
              >
                <Menu />
              </button>
              <div className="title">
                <h1>{pages[page]}</h1>
                <div>
                  <CalendarDays size={15} />
                  {longDate(data.today)}
                </div>
              </div>
              <button
                className="circle about"
                onClick={() => show({ type: 'about' })}
                aria-label="Sobre o projeto"
              >
                <CircleHelp size={20} />
              </button>
              <button
                aria-label="Alertas de estoque"
                className="circle bell"
                onClick={() => show({ type: 'alerts' })}
              >
                <Bell size={20} />
                {!!low.length && <i />}
              </button>
              <button className="primary" onClick={() => show({ type: action })}>
                <Plus size={19} />
                {captions[action]}
              </button>
            </header>
            {page === 'overview' && <Dashboard />}
            {page === 'reports' && <Reports period={filter} />}
            {page === 'orders' && <Orders key={orderView} filter={filter} />}
            {page === 'products' && <Products />}
            {page === 'stock' && <Stock key={filter} filter={filter} />}
            {page === 'customers' && <Customers />}
          </div>
        </main>
        {dialog && <Modal key={dialog.type + dialog.id} dialog={dialog} />}
        {toast && (
          <div className="toast" role="status">
            <Check size={18} />
            {toast}
            <button aria-label="Fechar aviso" onClick={() => setToast('')}>
              <X size={16} />
            </button>
          </div>
        )}
      </div>
    </Store.Provider>
  )
}

// O Streamlit volta a chamar o renderer após cada ação. Reutilizar a raiz
// preserva a navegação e os formulários quando o servidor rejeita um pedido.
export default function mount(props: Component) {
  const parent = props.parentElement
  let node = parent.querySelector<HTMLDivElement>('[data-loja]') as
    | (HTMLDivElement & { root?: Root })
    | null
  if (!node) {
    node = document.createElement('div')
    node.dataset.loja = ''
    parent.appendChild(node)
    node.root = createRoot(node)
  }
  node.root!.render(<App {...props} />)
}
