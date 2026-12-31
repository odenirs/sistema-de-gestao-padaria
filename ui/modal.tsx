import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowRight,
  ChevronRight,
  Minus,
  Plus,
  X,
  RotateCcw,
  CircleAlert,
  ExternalLink,
} from 'lucide-react'
import { money, available, useStore, matches, shortDate, type Dialog, type Status } from './model'
import { Photo, Empty, SearchBox, Badge, usePager } from './shared'

function Submit({ children, disabled = false }: { children: ReactNode; disabled?: boolean }) {
  const { busy } = useStore()
  return (
    <button className="primary" type="submit" disabled={busy || disabled}>
      {busy ? 'Salvando…' : children}
    </button>
  )
}
function Basket({ customer }: { customer?: number }) {
  const { data, people, send, go } = useStore()
  const [q, set] = useState('')
  const client = customer ? people.get(customer) : undefined
  const [name, setName] = useState(client?.name || '')
  const [phone, setPhone] = useState(client?.phone || '')
  const [cart, update] = useState<Record<number, number>>({})
  const selected = data.products.filter((p) => cart[p.id] > 0)
  const total = selected.reduce((v, p) => v + p.price * cart[p.id], 0)
  const products = data.products.filter((p) => matches(p.name, q))
  if (!data.products.length)
    return (
      <>
        <Empty>Cadastre o primeiro produto antes de abrir um pedido.</Empty>
        <button className="outline" onClick={() => go('products')}>
          Ir ao catálogo
        </button>
      </>
    )
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        send({
          action: 'order',
          name,
          phone,
          items: selected.map((p) => ({ product: p.id, price: p.price, qty: cart[p.id] })),
        })
      }}
    >
      <div className="fields">
        <label>
          Cliente
          <input
            required
            maxLength={80}
            placeholder="Nome do cliente"
            value={name}
            list="nomes"
            onChange={(e) => {
              const v = e.target.value
              setName(v)
              const same = data.customers.filter((c) => c.name === v)
              setPhone(same.length === 1 ? same[0].phone : '')
            }}
          />
        </label>
        <datalist id="nomes">
          {data.customers.map((c) => (
            <option key={c.id} value={c.name}>
              {c.phone}
            </option>
          ))}
        </datalist>
        <label>
          Telefone (opcional)
          <input
            type="tel"
            maxLength={25}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="(81) 00000-0000"
          />
        </label>
      </div>
      <SearchBox q={q} set={set} placeholder="Buscar produto" />
      <div className="basket">
        {products.map((p) => {
          const qty = cart[p.id] || 0
          const limit = available(p)
          function change(n: number) {
            update({ ...cart, [p.id]: Math.max(0, Math.min(limit, n)) })
          }
          return (
            <div key={p.id} className={'line ' + (qty ? 'chosen' : '')}>
              <Photo index={p.photo} />
              <div className="grow">
                <b>{p.name}</b>
                <small>
                  {money(p.price)} · {limit > 0 ? limit + ' disp.' : 'Esgotado'}
                </small>
              </div>
              <div className="stepper">
                <button
                  type="button"
                  aria-label={'Remover ' + p.name}
                  disabled={!qty}
                  onClick={() => change(qty - 1)}
                >
                  <Minus size={15} />
                </button>
                <input
                  aria-label={'Quantidade de ' + p.name}
                  inputMode="numeric"
                  value={qty || ''}
                  placeholder="0"
                  disabled={limit <= 0}
                  onChange={(e) => {
                    if (/^\d*$/.test(e.target.value)) change(+e.target.value)
                  }}
                />
                <button
                  type="button"
                  aria-label={'Adicionar ' + p.name}
                  disabled={qty >= limit}
                  onClick={() => change(qty + 1)}
                >
                  <Plus size={15} />
                </button>
              </div>
            </div>
          )
        })}
        {!products.length && <Empty>Nenhum produto encontrado.</Empty>}
      </div>
      <div className="form-end">
        <div>
          <small>Total · {selected.reduce((sum, p) => sum + cart[p.id], 0)} un.</small>
          <strong>{money(total)}</strong>
        </div>
        <Submit disabled={!selected.length || !name.trim()}>
          Criar pedido <ArrowRight size={16} />
        </Submit>
      </div>
    </form>
  )
}
function ProductForm({ id }: { id?: number }) {
  const { goods, data, send } = useStore()
  const p = id ? goods.get(id) : undefined
  const [photo, pick] = useState(p?.photo ?? null)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        send({
          action: 'product',
          id,
          name: f.get('name'),
          category: f.get('category'),
          price: Math.round(Number(f.get('price')) * 100),
          min: Number(f.get('min')),
          stock: Number(f.get('stock')),
          photo,
        })
      }}
    >
      <label>
        Nome do produto
        <input name="name" required maxLength={80} defaultValue={p?.name} />
      </label>
      <div className="fields">
        <label>
          Categoria
          <select name="category" defaultValue={p?.category}>
            {data.categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Preço (R$)
          <input
            name="price"
            type="number"
            min=".01"
            step=".01"
            max="100000"
            required
            defaultValue={p ? (p.price / 100).toFixed(2) : ''}
          />
        </label>
        {!p && (
          <label>
            Estoque inicial
            <input name="stock" type="number" min="0" defaultValue={0} required />
          </label>
        )}
        <label>
          Estoque mínimo
          <input name="min" type="number" min="0" defaultValue={p?.min ?? 10} required />
        </label>
      </div>
      <div>
        <b>Imagem do produto</b>
        <div className="photos">
          {[null, 0, 1, 2, 3, 4, 5, 6, 7, 8].map((v, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={photo === v}
              onClick={() => pick(v)}
              aria-label={
                [
                  'Sem foto',
                  'Pão francês',
                  'Croissant',
                  'Pão de queijo',
                  'Bolo',
                  'Cappuccino',
                  'Coxinha',
                  'Cookie',
                  'Pão italiano',
                  'Rolinho',
                ][i]
              }
            >
              <Photo index={v} />
            </button>
          ))}
        </div>
      </div>
      <Submit>Salvar produto</Submit>
    </form>
  )
}
function StockForm({ id }: { id?: number }) {
  const { data, go, send } = useStore()
  if (!data.products.length)
    return (
      <button className="outline" onClick={() => go('products')}>
        Cadastre um produto
      </button>
    )
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        send({
          action: 'stock',
          id: Number(f.get('id')),
          qty: Number(f.get('qty')),
          source: f.get('source'),
        })
      }}
    >
      <label>
        Produto
        <select defaultValue={id} name="id">
          {data.products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {available(p)} disp.
            </option>
          ))}
        </select>
      </label>
      <label>
        Quantidade
        <input name="qty" type="number" min="1" required defaultValue={1} />
      </label>
      <label>
        Origem
        <input name="source" defaultValue="Produção" maxLength={80} required />
      </label>
      <Submit>Registrar entrada</Submit>
    </form>
  )
}
function Details({ id }: { id: number }) {
  const { data, people, goods, show, send, busy } = useStore()
  const order = data.orders.find((o) => o.id === id)!
  const customer = people.get(order.customer)
  const next: Partial<Record<Status, [Status, string]>> = {
    recebido: ['em_producao', 'Iniciar produção'],
    em_producao: ['pronto', 'Marcar como pronto'],
    pronto: ['entregue', 'Confirmar entrega'],
  }
  const step = next[order.status]
  return (
    <>
      <div className="between">
        <div>
          <b>{customer?.name}</b>
          <small>
            {customer?.phone} · {shortDate(order.created)} às {order.created.slice(11, 16)}
          </small>
        </div>
        <Badge status={order.status} />
      </div>
      <div>
        {order.items.map((i) => (
          <div className="line" key={i.product}>
            <Photo index={goods.get(i.product)?.photo ?? null} />
            <div className="grow">
              {goods.get(i.product)?.name}
              <small>
                {i.qty} × {money(i.price)}
              </small>
            </div>
            <b>{money(i.qty * i.price)}</b>
          </div>
        ))}
      </div>
      <div className="between">
        Total<strong>{money(order.total)}</strong>
      </div>
      {order.delivered && (
        <p>
          Entregue em {order.delivered.slice(0, 10).split('-').reverse().join('/')} às{' '}
          {order.delivered.slice(11, 16)}.
        </p>
      )}
      {order.status === 'pronto' && (
        <p>A entrega registra a saída do estoque e soma o valor ao faturamento de hoje.</p>
      )}
      {step && (
        <div className="form-end">
          <button disabled={busy} className="danger" onClick={() => show({ type: 'cancel', id })}>
            Cancelar pedido
          </button>
          <button
            disabled={busy}
            className="primary"
            onClick={() => send({ action: 'status', id, status: step[0] })}
          >
            {step[1]} <ArrowRight size={16} />
          </button>
        </div>
      )}
    </>
  )
}
function CustomerView({ id }: { id: number }) {
  const { data, show, people } = useStore()
  const { list, footer } = usePager(
    data.orders.filter((o) => o.customer === id),
    String(id),
    6,
  )
  return (
    <>
      <div className="between">
        <span>{people.get(id)?.phone || 'Sem telefone'}</span>
        <button className="primary" onClick={() => show({ type: 'order', id })}>
          <Plus size={17} />
          Novo pedido
        </button>
      </div>
      <div>
        {list.map((o) => (
          <button className="line" key={o.id} onClick={() => show({ type: 'details', id: o.id })}>
            <b>#{o.id}</b>
            <span className="grow">{shortDate(o.created)}</span>
            <Badge status={o.status} />
            {money(o.total)}
          </button>
        ))}
        {footer}
      </div>
    </>
  )
}
function About() {
  const { data, show } = useStore()
  return (
    <>
      <div className="shop" />
      <p>
        Sistema de gestão de padaria desenvolvido por <b>Odenir Soares</b> no curso de Sistemas de
        Informação da UNINASSAU.
      </p>
      {data.demo ? (
        <p>
          Os dados são fictícios e isolados nesta sessão. Experimente criar um pedido, acompanhar a
          produção e confirmar a entrega. Recarregar a página reinicia a demonstração.
        </p>
      ) : (
        <p>As alterações são salvas no banco local configurado.</p>
      )}
      <p>Python, Streamlit, SQLite, React e TypeScript.</p>
      <div className="between">
        <a
          className="link"
          href="https://github.com/odenirs/sistema-de-gestao-padaria"
          target="_blank"
          rel="noreferrer"
        >
          GitHub <ExternalLink size={15} />
        </a>
        {data.demo && (
          <button className="outline" onClick={() => show({ type: 'reset' })}>
            <RotateCcw size={16} />
            Reiniciar demonstração
          </button>
        )}
      </div>
    </>
  )
}
export function Modal({ dialog }: { dialog: Dialog }) {
  const { people, low, error, busy, show, send } = useStore()
  const { type, id } = dialog
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  const titles = {
    order: 'Novo pedido',
    product: id ? 'Editar produto' : 'Novo produto',
    stock: 'Entrada de estoque',
    details: 'Pedido #' + id,
    alerts: 'Alertas de estoque',
    about: 'Café em Família',
    reset: 'Reiniciar demonstração?',
    cancel: 'Cancelar pedido #' + id + '?',
    customer: people.get(id!)?.name,
  }
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault()
        show(null)
      }}
      onClick={(e) => {
        if (e.target === ref.current) show(null)
      }}
    >
      <div className="modal-body">
        <div className="between">
          <h2 id="dialog-title">{titles[type]}</h2>
          <button aria-label="Fechar" disabled={busy} onClick={() => show(null)}>
            <X size={21} />
          </button>
        </div>
        {type === 'order' && <Basket customer={id} />}
        {type === 'product' && <ProductForm id={id} />}
        {type === 'stock' && <StockForm id={id} />}
        {type === 'details' && <Details id={id!} />}
        {type === 'customer' && <CustomerView id={id!} />}
        {type === 'alerts' &&
          (low.length ? (
            <div>
              {low.map((p) => (
                <button
                  key={p.id}
                  className="line"
                  onClick={() => show({ type: 'stock', id: p.id })}
                >
                  <Photo index={p.photo} />
                  <div className="grow">
                    {p.name}
                    <small>
                      {available(p)} disponíveis · mínimo de {p.min}
                    </small>
                  </div>
                  <span className="link">
                    Repor <ChevronRight size={15} />
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <Empty>Todos os produtos estão acima do mínimo.</Empty>
          ))}
        {type === 'about' && <About />}
        {type === 'cancel' && (
          <>
            <p>Os produtos serão liberados para outros pedidos. Esta ação é definitiva.</p>
            <div className="between">
              <button onClick={() => show({ type: 'details', id })}>Voltar</button>
              <button
                disabled={busy}
                className="primary"
                onClick={() => send({ action: 'status', id, status: 'cancelado' })}
              >
                Confirmar cancelamento
              </button>
            </div>
          </>
        )}
        {type === 'reset' && (
          <>
            <p>Isso apaga as alterações feitas nesta sessão e restaura os dados fictícios.</p>
            <button className="primary" disabled={busy} onClick={() => send({ action: 'reset' })}>
              Reiniciar demonstração
            </button>
          </>
        )}
        {error && (
          <div className="error" role="alert">
            <CircleAlert size={18} />
            {error}
          </div>
        )}
      </div>
    </dialog>
  )
}
