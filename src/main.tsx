import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { eips, forks, networks, repository, type Network } from './catalog'
import { I18nProvider, LocaleSwitch, useT, type Translate } from './i18n'
import { snapshot, stale, type Assessment, type Snapshot, type Status as StatusKey } from './model'
import { chip, Icon, iconBtn, label, link, Mark, navItem, Out, PageHead, Panel, Stat, Status, StatusMark, Tag } from './ui'
import './style.css'

const base = import.meta.env.BASE_URL
const latestPath = `${base}data/latest.json`
const formatDate = (value: string) => new Date(value).toISOString().replace('T', ' ').slice(0, 16) + ' UTC'
const spec = (id: number) => `https://eips.ethereum.org/EIPS/eip-${id}`
const ext = { target: '_blank', rel: 'noreferrer noopener' } as const
const statusName: Record<StatusKey, string> = { supported: 'Verified', partial: 'Partial', modified: 'Modified', unsupported: 'Unsupported', unknown: 'Unknown' }
/** Issue-form prefill: field ids match .github/ISSUE_TEMPLATE/correction.yml. Only public catalog values go in the URL. */
const correctionUrl = (network?: Network, id?: number, status?: string) => {
  const q = new URLSearchParams({ template: 'correction.yml' })
  if (network && id) {
    q.set('title', `[Correction] ${network.name} EIP-${id}`)
    q.set('network', network.name)
    q.set('eip', `EIP-${id}`)
    if (status) q.set('shown', status)
  }
  return `${repository}/issues/new?${q}`
}
const statuses: StatusKey[] = ['supported', 'partial', 'modified', 'unsupported', 'unknown']

const tabs = ['hardforks', 'eips', 'changes', 'methodology'] as const
type Tab = typeof tabs[number]

type Fork = typeof forks[number]
const forkEips = (fork: Fork) => eips.filter(eip => (fork.ids as readonly number[]).includes(eip.id))
const forkOf = (id: number) => forks.find(fork => (fork.ids as readonly number[]).includes(id))
/** EIPs whose fork has no mainnet date cannot be live on Ethereum itself. */
const unscheduled = (id: number) => forkOf(id)?.date === null
const notActivated = (network: Network, id: number) => network.id === 'ethereum' && unscheduled(id)

function readLocation() {
  const [view, cell = ''] = location.hash.slice(1).split('/')
  const tab = tabs.find(item => item === view) ?? 'hardforks'
  const [network = '', key = ''] = cell.split(':')
  return { tab, network, key }
}

function useTheme() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => document.documentElement.classList.contains('light') ? 'light' : 'dark')
  useEffect(() => {
    const el = document.documentElement
    el.classList.toggle('light', theme === 'light')
    el.classList.toggle('dark', theme === 'dark')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f4f4f3' : '#111112')
    try { localStorage.setItem('evm-theme', theme) } catch { /* private mode */ }
  }, [theme])
  return { theme, toggle: () => setTheme(t => (t === 'dark' ? 'light' : 'dark')) }
}

function Tabs({ tab, className }: { tab: Tab; className: string }) {
  const { t } = useT()
  return <nav aria-label={t('nav.views')} className={className}>
    {tabs.map(x => <a key={x} href={'#' + x} aria-current={x === tab ? 'page' : undefined} className={navItem(x === tab)}>{t(`tab.${x}`)}</a>)}
  </nav>
}

function Header({ tab }: { tab: Tab }) {
  const { t } = useT()
  const { theme, toggle } = useTheme()
  return (
    <header className="sticky top-0 z-40 border-b border-ink-800 bg-ink-900/95 backdrop-blur-sm">
      <div className="mx-auto flex h-12 max-w-7xl items-center gap-2 px-4 sm:px-6">
        <a href="#hardforks" className="flex shrink-0 items-center gap-2">
          <Mark /><span className="text-[14px] font-semibold tracking-[.01em] text-ink-100">EVM Observatory</span>
        </a>
        <Tabs tab={tab} className="ml-3 hidden items-center gap-0.5 md:flex" />
        <div className="ml-auto flex shrink-0 items-center gap-1">
          <LocaleSwitch />
          <a href={latestPath} download className={`${iconBtn} max-[380px]:hidden`} aria-label={t('nav.download')} title={t('nav.download')}>{Icon.download}</a>
          <button type="button" onClick={toggle} className={iconBtn} aria-label={t('nav.theme')} aria-pressed={theme === 'light'}
            title={t('nav.theme')}>{theme === 'dark' ? Icon.moon : Icon.sun}</button>
          <a href={repository} {...ext} className={iconBtn} aria-label={t('nav.source')} title={t('nav.source')}>{Icon.github}</a>
        </div>
      </div>
      {/* Below md the tabs get their own scrollable row rather than a menu: there are only four. */}
      <Tabs tab={tab} className="flex gap-0.5 overflow-x-auto border-t border-ink-800 px-3 py-1.5 md:hidden" />
    </header>
  )
}

function Detail({ network, id, result }: { network: Network; id: number; result?: Assessment }) {
  const { t } = useT()
  const eip = eips.find(item => item.id === id)
  const inactive = notActivated(network, id)
  return (
    <div className="flex flex-col gap-3 px-4 py-4 sm:px-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h3 className="text-[14px] font-medium text-ink-50">EIP-{id} · {eip?.name}</h3>
        <Status result={result} />
        <span className="ml-auto flex gap-3">
          <a href={spec(id)} {...ext} className={`text-[12px] text-ink-400 ${link}`}>{t('detail.spec')}<Out /></a>
          <a href={correctionUrl(network, id, inactive && (result?.status ?? 'unknown') === 'unknown' ? 'Not activated' : statusName[result?.status ?? 'unknown'])} {...ext}
            className={`text-[12px] text-ink-400 ${link}`}>{t('detail.report')}<Out /></a>
        </span>
      </div>
      <p className="font-mono text-[12px] text-ink-400">
        {result?.observedAt ? t('detail.observed', { time: formatDate(result.observedAt) }) : t('detail.never')}
        {result?.attemptedAt && t('detail.attempt', { time: formatDate(result.attemptedAt) })}
      </p>
      {inactive && <p className="text-[13px] text-ink-300">{t('detail.inactive', { fork: forkOf(id)?.name ?? '' })}</p>}
      {result?.issue && !inactive && <p role="status" className="text-[13px] text-ink-300">{result.issue}</p>}
      {!!result?.evidence.length && <div className="flex flex-col gap-2">
        {result.evidence.map((item, index) => (
          <details key={index} className="rounded-lg border border-ink-800 bg-ink-950/40">
            <summary className="flex items-center gap-2 px-3 py-2 text-[13px] text-ink-200 hover:text-ink-50">
              {Icon.chev}<span className="min-w-0 flex-1">{item.note}</span>
              <span className="hidden font-mono text-[11px] text-ink-500 sm:inline">{item.method}</span>
            </summary>
            <dl className="grid grid-cols-1 sm:grid-cols-[96px_minmax(0,1fr)] gap-x-3 gap-y-1.5 border-t border-ink-800 px-3 py-3 font-mono text-[12px]">
              <Row k={t('ev.method')} v={item.method} />
              {item.endpoint && <Row k={t('ev.endpoint')} v={item.endpoint} />}
              {item.block && <Row k={t('ev.block')} v={<><a href={`${network.explorer}/block/${item.block}`} {...ext} className={link}>{item.block}<Out /></a><br /><span className="text-ink-400">{item.blockHash}</span></>} />}
              {item.txHash && <Row k={t('ev.tx')} v={<a href={`${network.explorer}/tx/${item.txHash}`} {...ext} className={link}>{item.txHash}<Out /></a>} />}
              {item.to && <Row k={t('ev.to')} v={item.to} />}
              {item.gasPrice && <Row k={t('ev.gas')} v={item.gasPrice} />}
              {item.input && <Row k={t('ev.input')} v={item.input} />}
              <Row k={t('ev.expected')} v={item.expected} />
              <Row k={t('ev.observed')} v={item.actual} />
              {item.source && <Row k={t('ev.source')} v={<a href={item.source} {...ext} className={link}>{t('ev.docs')}<Out /></a>} />}
            </dl>
          </details>
        ))}
      </div>}
    </div>
  )
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return <><dt className="mt-1.5 text-[11px] text-ink-500 first:mt-0 sm:mt-0 sm:text-[12px] sm:text-ink-400">{k}</dt><dd className="break-all text-ink-200">{v}</dd></>
}

/** One-line summary under a hardfork cell's count, most notable state first. */
function forkSummary(t: Translate, network: Network, fork: Fork, rows: (Assessment | undefined)[]) {
  const count = (s: StatusKey) => rows.filter(r => r?.status === s).length
  if (rows.some(r => r?.early)) return t('sum.early')
  if (count('modified')) return t('sum.modified')
  if (count('unsupported')) return t('sum.unsupported', { n: count('unsupported') })
  if (network.id === 'ethereum' && fork.date === null) return t('sum.inactive')
  if (rows.some(r => !r || r.status === 'unknown')) return t('sum.pending')
  if (count('partial')) return t('sum.partial', { n: count('partial') })
  if (rows.some(r => stale(r))) return t('sum.stale')
  return t('sum.all')
}

function Matrix({ data, tab, network: selNetwork, selKey }: { data?: Snapshot; tab: 'hardforks' | 'eips'; network: string; selKey: string }) {
  const { t } = useT()
  const [query, setQuery] = useState('')
  const [env, setEnv] = useState<'All' | Network['environment']>('All')
  const byKey = new Map(data?.assessments.map(item => [`${item.network}/${item.eip}`, item]))
  const result = (network: Network, id: number) => byKey.get(`${network.id}/${id}`)
  const visible = networks.filter(n => (env === 'All' || env === n.environment) &&
    `${n.name} ${n.chainId} ${n.kind}`.toLowerCase().includes(query.trim().toLowerCase()))
  const hardforks = tab === 'hardforks'
  const network = networks.find(n => n.id === selNetwork)
  const fork = hardforks ? forks.find(f => f.id === selKey) : undefined
  const eip = !hardforks ? eips.find(e => String(e.id) === selKey) : undefined
  const open = Boolean(network && (fork || eip))

  useEffect(() => {
    if (open) document.getElementById('detail')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [open, selNetwork, selKey])

  const cellLink = (n: Network, key: string) => (n.id === selNetwork && key === selKey) ? `#${tab}` : `#${tab}/${n.id}:${key}`
  const cellCls = (active: boolean) => `flex h-full min-h-[60px] flex-col justify-center gap-0.5 px-3 py-2.5 transition-colors hover:bg-ink-800 ${active ? 'bg-ink-800 shadow-[inset_0_0_0_1px_var(--ink-400)]' : ''}`
  const columns = hardforks ? forks.length : eips.length

  return <>
    <Panel delay={0.1} title={hardforks ? t('matrix.hardforks') : t('matrix.eips')}
      eyebrow={t('matrix.count', { shown: visible.length, total: networks.length })}
      right={<div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
        <input aria-label={t('matrix.filter')} placeholder={t('matrix.filter')} value={query} onChange={e => setQuery(e.target.value)}
          className="h-7 min-w-0 flex-1 rounded-lg sm:w-40 sm:flex-none border border-ink-700 bg-ink-950 px-2.5 text-[13px] text-ink-100 placeholder:text-ink-500 focus:border-ink-400 focus:outline-none" />
        <div role="radiogroup" aria-label={t('matrix.env')} className="flex gap-1">
          {(['All', 'Mainnet', 'Testnet'] as const).map(v =>
            <button key={v} type="button" role="radio" aria-checked={env === v} onClick={() => setEnv(v)} className={chip(env === v)}>{t(`env.${v}`)}</button>)}
        </div>
      </div>}>
      <div className="hidden overflow-x-auto md:block" tabIndex={0} aria-label={t('matrix.scroll')}>
        <table className="w-full border-separate border-spacing-0 text-left" style={{ minWidth: 200 + columns * 128 }}>
          <thead>
            <tr>
              <th scope="col" className={`sticky left-0 z-10 border-r border-b border-ink-800 bg-ink-900 px-4 py-3 sm:px-5 ${label}`}>{t('matrix.network')}</th>
              {hardforks ? forks.map(f => (
                <th key={f.id} scope="col" className="border-b border-l border-ink-800 px-3 py-3 align-top font-normal first-of-type:border-l-0">
                  <a href={f.source} {...ext} className="text-[13px] font-medium text-ink-100 hover:underline">{f.name}<Out /></a>
                  <span className="mt-0.5 block font-mono text-[11px] text-ink-400">{f.date ?? t('matrix.unscheduled')}</span>
                  <span className="block font-mono text-[11px] text-ink-500">{t('matrix.tracked', { n: forkEips(f).length, total: f.ids.length })}</span>
                </th>
              )) : eips.map(e => (
                <th key={e.id} scope="col" className="border-b border-l border-ink-800 px-3 py-3 align-top font-normal">
                  <a href={spec(e.id)} {...ext} className="font-mono text-[13px] font-medium text-ink-100 hover:underline">EIP-{e.id}</a>
                  <span className="mt-0.5 block text-[12px] text-ink-400">{e.name}</span>
                  <span className="block font-mono text-[10px] tracking-[.035em] text-ink-500 uppercase">{forkOf(e.id)?.name ?? ''}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map(n => (
              <tr key={n.id} className="[&:last-child>*]:border-b-0">
                <th scope="row" className="sticky left-0 z-10 border-r border-b border-ink-800 bg-ink-900 px-4 py-2.5 align-middle font-normal sm:px-5">
                  <span className="block text-[13px] font-medium text-ink-100">{n.name}</span>
                  <span className="block font-mono text-[11px] text-ink-400">{n.kind} · {n.chainId}{n.environment === 'Testnet' && ` · ${t('matrix.testnet')}`}</span>
                </th>
                {hardforks ? forks.map(f => {
                  const tracked = forkEips(f)
                  const rows = tracked.map(e => result(n, e.id))
                  const verified = rows.filter(r => r?.status === 'supported' && !stale(r)).length
                  const active = n.id === selNetwork && f.id === selKey
                  return <td key={f.id} className="border-b border-l border-ink-800 p-0">
                    {tracked.length ? <a href={cellLink(n, f.id)} aria-expanded={active} className={cellCls(active)}
                      aria-label={t('matrix.cell', { network: n.name, fork: f.name, n: verified, total: tracked.length })}>
                      <span className="font-mono text-[15px] text-ink-50">{verified}<span className="text-ink-500"> / {tracked.length}</span></span>
                      <span className="text-[11px] text-ink-400">{forkSummary(t, n, f, rows)}</span>
                    </a> : <span className="flex min-h-[60px] items-center px-3 text-[12px] text-ink-500">{t('matrix.none')}</span>}
                  </td>
                }) : eips.map(e => {
                  const active = n.id === selNetwork && String(e.id) === selKey
                  const r = result(n, e.id)
                  const state = r?.status ?? 'unknown'
                  return <td key={e.id} className="border-b border-l border-ink-800 p-0">
                    <a href={cellLink(n, String(e.id))} aria-expanded={active} className={cellCls(active)}
                      aria-label={`${n.name} EIP-${e.id}: ${t(`status.${state}`)}`}>
                      {notActivated(n, e.id) && state === 'unknown'
                        ? <span className="text-[13px] text-ink-500">{t('sum.inactive')}</span>
                        : <Status result={r} />}
                    </a>
                  </td>
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {!visible.length && <p className="px-5 py-6 text-[13px] text-ink-400">{t('matrix.empty')}</p>}
      </div>
      {/* Below md a 7-column table only scrolls sideways, so each network becomes a card. */}
      <ul className="divide-y divide-ink-800 md:hidden">
        {visible.map(n => (
          <li key={n.id} className="px-4 py-3">
            <p className="text-[14px] font-medium text-ink-100">{n.name}</p>
            <p className="mb-2 font-mono text-[11px] text-ink-400">{n.kind} · {n.chainId}{n.environment === 'Testnet' && ` · ${t('matrix.testnet')}`}</p>
            <div className="grid grid-cols-2 gap-1.5">
              {hardforks ? forks.map(f => {
                const tracked = forkEips(f)
                const rows = tracked.map(e => result(n, e.id))
                const verified = rows.filter(r => r?.status === 'supported' && !stale(r)).length
                const active = n.id === selNetwork && f.id === selKey
                return <a key={f.id} href={cellLink(n, f.id)} aria-expanded={active}
                  className={`flex flex-col gap-0.5 rounded-lg border px-3 py-2 ${active ? 'border-ink-400 bg-ink-800' : 'border-ink-800 bg-ink-950/40'}`}>
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[12px] text-ink-300">{f.name}</span>
                    <span className="font-mono text-[13px] text-ink-50">{verified}<span className="text-ink-500">/{tracked.length}</span></span>
                  </span>
                  <span className="truncate text-[11px] text-ink-400">{forkSummary(t, n, f, rows)}</span>
                </a>
              }) : eips.map(e => {
                const r = result(n, e.id)
                const active = n.id === selNetwork && String(e.id) === selKey
                return <a key={e.id} href={cellLink(n, String(e.id))} aria-expanded={active}
                  className={`flex flex-col gap-1 rounded-lg border px-3 py-2 ${active ? 'border-ink-400 bg-ink-800' : 'border-ink-800 bg-ink-950/40'}`}>
                  <span className="truncate text-[12px] text-ink-300"><span className="font-mono">EIP-{e.id}</span> · {e.name}</span>
                  {notActivated(n, e.id) && (r?.status ?? 'unknown') === 'unknown'
                    ? <span className="text-[13px] text-ink-500">{t('sum.inactive')}</span>
                    : <Status result={r} />}
                </a>
              })}
            </div>
          </li>
        ))}
        {!visible.length && <li className="px-4 py-6 text-[13px] text-ink-400">{t('matrix.empty')}</li>}
      </ul>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-ink-800 px-4 py-3 sm:px-5">
        {statuses.map(s => <StatusMark key={s} status={s} />)}
        <span className="flex items-center gap-1.5 text-[12px] text-ink-400"><Tag>{t('tag.early')}</Tag> {t('legend.early')}</span>
        <span className="flex items-center gap-1.5 text-[12px] text-ink-400"><Tag>{t('tag.stale')}</Tag> {t('legend.stale')}</span>
      </div>
    </Panel>

    {open && network && <Panel id="detail" title={`${network.name} · ${fork ? fork.name : `EIP-${eip!.id}`}`}
      eyebrow={t('detail.chain', { kind: network.kind, id: network.chainId })}
      right={<a href={`#${tab}`} className={iconBtn} aria-label={t('detail.close')}>{Icon.close}</a>}>
      {fork && <p className="border-b border-ink-800 px-4 py-3 text-[13px] text-ink-400 sm:px-5">
        {t('detail.tracks', { n: forkEips(fork).length, total: fork.ids.length, fork: fork.name })}
        {fork.ids.length > forkEips(fork).length && <> {t('detail.untracked')} <span className="font-mono text-[12px]">{fork.ids.filter(id => !forkEips(fork).some(e => e.id === id)).map((id, i) => <span key={id} className="whitespace-nowrap">{i ? ', ' : ''}EIP-{id}</span>)}</span></>}
      </p>}
      <div className="divide-y divide-ink-800">
        {(fork ? forkEips(fork) : [eip!]).map(e => <Detail key={e.id} network={network} id={e.id} result={result(network, e.id)} />)}
      </div>
      <p className="border-t border-ink-800 px-4 py-2.5 text-[11px] text-ink-500 sm:px-5">{t('detail.rawNote')}</p>
    </Panel>}
  </>
}

function Changes({ data }: { data: Snapshot }) {
  const { t } = useT()
  const events = [...data.history].reverse()
  return <Panel delay={0.1} title={t('changes.title')} eyebrow={t('changes.count', { n: events.length })}>
    {!events.length && <p className="px-5 py-6 text-[13px] text-ink-400">{t('changes.empty')}</p>}
    <ol className="divide-y divide-ink-800">
      {events.map((event, index) => (
        <li key={index} className="grid grid-cols-1 gap-x-4 gap-y-1 px-4 py-2.5 sm:grid-cols-[150px_minmax(0,1fr)_auto_auto] sm:items-center sm:px-5">
          <time className="font-mono text-[12px] text-ink-400">{formatDate(event.time)}</time>
          <a href={`#eips/${event.network}:${event.eip}`} className="text-[13px] text-ink-100 hover:underline">
            {networks.find(n => n.id === event.network)?.name ?? event.network} <span className="font-mono text-ink-400">· EIP-{event.eip}</span>
          </a>
          <span className="flex items-center gap-2"><StatusMark status={event.from} /><span className="text-ink-500">→</span><StatusMark status={event.to} />{event.early && <Tag>{t('tag.early')}</Tag>}</span>
          <a href={`${base}data/snapshots/${event.snapshot}.json`} {...ext} className={`font-mono text-[12px] text-ink-400 ${link}`}>{t('changes.snapshot')}<Out /></a>
        </li>
      ))}
    </ol>
  </Panel>
}

const sections = ['probes', 'sys', 'logs', 'status', 'stale', 'fork', 'early', 'report'] as const

function Methodology() {
  const { t } = useT()
  return <>
    <div className="grid gap-4 md:grid-cols-2">
      {sections.map((s, i) => (
        <Panel key={s} title={t(`m.${s}.t`)} eyebrow={String(i + 1).padStart(2, '0')} delay={0.05 * i}>
          <p className="px-4 py-4 text-[13px] leading-relaxed text-ink-300 sm:px-5">{t(`m.${s}.b`)}</p>
        </Panel>
      ))}
    </div>
    <p className="text-[13px] text-ink-400">{t('m.repro.pre')} <code className="font-mono text-ink-200">eth_call</code> {t('m.repro.post')} <a href={repository + '#interpret-and-reproduce-the-evidence'} {...ext} className={link}>README<Out /></a>.</p>
  </>
}

function App() {
  const { t } = useT()
  const [data, setData] = useState<Snapshot>()
  const [error, setError] = useState(false)
  const [route, setRoute] = useState(readLocation)

  useEffect(() => {
    fetch(latestPath).then(r => { if (!r.ok) throw new Error('Snapshot unavailable'); return r.json() })
      .then(value => setData(snapshot.parse(value))).catch(() => setError(true))
    const change = () => setRoute(readLocation())
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])

  const { tab } = route
  const live = data?.assessments.filter(a => a.network !== 'ethereum' || !unscheduled(a.eip)) ?? []
  const verified = live.filter(a => a.status === 'supported' && !stale(a)).length

  return <>
    <div aria-hidden className="bg-grid pointer-events-none fixed inset-0 -z-10" />
    <Header tab={tab} />
    <main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <PageHead title={t(`head.${tab}.title`)} lead={t(`head.${tab}.lead`)} status={
        <p className={`flex items-center gap-2 ${label}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${data ? 'bg-ink-100' : 'bg-ink-600'}`} />
          {error ? t('scan.failed') : data?.generatedAt ? t('scan.at', { time: formatDate(data.generatedAt) }) : t('scan.loading')}
        </p>} />

      {error && <div role="alert" className="flex items-center gap-3 rounded-xl border border-ink-700 bg-ink-900 px-4 py-3 text-[13px] text-ink-200">
        {t('error.load')}
        <button type="button" onClick={() => location.reload()} className={chip(false)}>{t('error.retry')}</button>
      </div>}

      {(tab === 'hardforks' || tab === 'eips') && <>
        <section className="animate-rise grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-ink-800 bg-ink-800 md:grid-cols-4 [&>*]:bg-ink-900">
          <Stat name={t('stat.networks')} value={networks.length} sub={t('stat.networks.sub', { main: networks.filter(n => n.environment === 'Mainnet').length, test: networks.filter(n => n.environment === 'Testnet').length })} />
          <Stat name={t('stat.eips')} value={eips.length} sub={t('stat.eips.sub', { n: new Set(eips.map(e => forkOf(e.id)?.id)).size })} />
          <Stat name={t('stat.verified')} value={data ? <>{verified}<span className="text-ink-500"> / {live.length}</span></> : '—'} sub={t('stat.verified.sub')} />
          <Stat name={t('stat.changes')} value={data ? data.history.length : '—'} sub={t('stat.changes.sub')} />
        </section>
        <Matrix data={data} tab={tab} network={route.network} selKey={route.key} />
      </>}
      {tab === 'changes' && data && <Changes data={data} />}
      {tab === 'methodology' && <Methodology />}
    </main>
    <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 border-t border-ink-800 px-4 py-5 font-mono text-[11px] text-ink-400 sm:px-6">
      <span>{t('footer.tagline')}</span>
      <span className="flex gap-4">
        <a href={correctionUrl()} {...ext} className={link}>{t('footer.report')}<Out /></a>
        <a href={repository} {...ext} className={link}>{t('footer.source')}<Out /></a>
      </span>
    </footer>
  </>
}

createRoot(document.getElementById('root')!).render(<I18nProvider><App /></I18nProvider>)
