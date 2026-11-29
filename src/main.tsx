import { Fragment, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { eips, forks, networks, repository, type Network } from './catalog'
import { snapshot, stale, type Assessment, type Snapshot, type Status } from './model'
import './style.css'

const base = import.meta.env.BASE_URL
const labels: Record<Status, string> = {
  supported: 'Verified', partial: 'Partial', modified: 'Modified', unsupported: 'Unsupported', unknown: 'Unknown',
}
const symbols: Record<Status, string> = {
  supported: '✓', partial: '◐', modified: '◇', unsupported: '×', unknown: '·',
}
const formatDate = (value: string) => new Date(value).toISOString().replace('T', ' ').slice(0, 16) + ' UTC'
const spec = (id: number) => `https://eips.ethereum.org/EIPS/eip-${id}`
const latestPath = `${base}data/latest.json`
const tabs = ['Hardforks', 'EIPs', 'Changes', 'Methodology'] as const
type Tab = typeof tabs[number]
const readLocation = () => {
  const [view, cell] = location.hash.slice(1).split('/')
  return { tab: tabs.find(item => item.toLowerCase() === view) ?? tabs[0], cell: cell ?? '' }
}

function Badge({ result }: { result?: Assessment }) {
  const state = result?.status ?? 'unknown'
  return <span className={'badge ' + state}><b aria-hidden="true">{symbols[state]}</b> {labels[state]}
    {result?.early && <span className="early">Early</span>}{stale(result) && <span className="early">Stale</span>}
  </span>
}

function Detail({ network, id, result }: { network: Network; id: number; result?: Assessment }) {
  const eip = eips.find(item => item.id === id)
  return <div className="detail">
    <div className="flex flex-wrap items-center gap-3">
      <h3>{network.name} / EIP-{id} · {eip?.name}</h3><Badge result={result} />
      <a className="source" href={spec(id)}>Specification ↗</a>
    </div>
    <p>{result?.observedAt ? `Last verified ${formatDate(result.observedAt)}` : 'No conclusive observation yet.'}
      {result?.attemptedAt && ` · Last attempt ${formatDate(result.attemptedAt)}`}</p>
    {result?.issue && <p role="status">{result.issue}</p>}
    {result?.evidence.map((item, index) => <details key={index} className="evidence">
      <summary>{item.note}</summary>
      <dl>
        <dt>Method</dt><dd><code>{item.method}</code></dd>
        {item.endpoint && <><dt>Endpoint</dt><dd><code>{item.endpoint}</code></dd></>}
        {item.block && <><dt>Block</dt><dd><a href={`${network.explorer}/block/${item.block}`}>{item.block} ↗</a> <code>{item.blockHash}</code></dd></>}
        {item.txHash && <><dt>Transaction</dt><dd><a href={`${network.explorer}/tx/${item.txHash}`}>{item.txHash} ↗</a></dd></>}
        {item.to && <><dt>To</dt><dd><code>{item.to}</code></dd></>}
        {item.gasPrice && <><dt>Gas price</dt><dd><code>{item.gasPrice}</code></dd></>}
        {item.input && <><dt>Input</dt><dd><code>{item.input}</code></dd></>}
        <dt>Expected</dt><dd><code>{item.expected}</code></dd>
        <dt>Observed</dt><dd><code>{item.actual}</code></dd>
        {item.source && <><dt>Source</dt><dd><a href={item.source}>Official documentation ↗</a></dd></>}
      </dl>
    </details>)}
  </div>
}

function Methodology() {
  return <div className="method">
    <h2>Verification methodology</h2>
    <h3>Read-only RPC probes</h3>
    <p>The scanner checks chain identity, pins a block and rechecks its hash after running the probes. Ethereum uses the finalized block when available. Other networks use a 32-block observation depth. Opcode and precompile probes compare exact return data against a control. Native transfer logs are checked against canonical receipts.</p>
    <h3>Status and coverage</h3>
    <p>Verified means the tracked vectors passed. Partial means a subset of behavior has evidence. Modified identifies a verified deviation. Unsupported requires corroborating negative results across two endpoint hosts. Unknown covers missing evidence, provider errors and conflicting observations. A failed rerun preserves the last conclusive evidence, which is marked stale after 72 hours.</p>
    <h3>Fork coverage and early adoption</h3>
    <p>The numerator counts verified EIPs, and the denominator counts catalogued EIPs with probes. Each fork header shows its source list size. Early adoption requires a dated or genesis-linked source and a live observation. Preview fork membership can change.</p>
    <a className="source" href={repository + '/blob/main/README.md'}>Reproduce a scan ↗</a>
  </div>
}

function App() {
  const [data, setData] = useState<Snapshot>()
  const [error, setError] = useState(false)
  const [route, setRoute] = useState(readLocation)
  const [query, setQuery] = useState('')
  const [environment, setEnvironment] = useState('All networks')
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('evm-theme')
    if (saved === 'dark' || saved === 'light') return saved
    return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
  })

  useEffect(() => {
    fetch(latestPath).then(response => {
      if (!response.ok) throw new Error('Snapshot unavailable')
      return response.json()
    }).then(value => setData(snapshot.parse(value))).catch(() => setError(true))
    const change = () => setRoute(readLocation())
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('evm-theme', theme)
  }, [theme])

  const byKey = new Map(data?.assessments.map(item => [`${item.network}/${item.eip}`, item]))
  const result = (network: Network, id: number) => byKey.get(`${network.id}/${id}`)
  const visible = networks.filter(network =>
    (environment === 'All networks' || environment === network.environment) &&
    `${network.name} ${network.chainId} ${network.kind}`.toLowerCase().includes(query.trim().toLowerCase()))
  const verified = data?.assessments.filter(item => item.status === 'supported' && !stale(item)).length ?? 0
  const prefix = '#' + route.tab.toLowerCase()
  const matrix = route.tab === 'Hardforks' || route.tab === 'EIPs'

  return <>
    <header className="top"><div className="frame flex items-center justify-between gap-4">
      <a className="brand" href="#hardforks"><span aria-hidden="true" className="mark">⌖</span> EVM Observatory</a>
      <div className="flex items-center gap-4">
        <a href={repository}>GitHub ↗</a>
        <button className="theme" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Use light mode' : 'Use dark mode'}>{theme === 'dark' ? '☼' : '◐'}</button>
      </div>
    </div></header>
    <main className="frame">
      <section className="hero">
        <span className="eyebrow">ETHEREUM PROTOCOL TRACKER</span>
        <h1>EVM Observatory</h1>
        <p>Track how EVM networks adopt Ethereum hardforks and EIPs, with evidence from live RPCs.</p>
        <div className="metrics grid grid-cols-2 md:grid-cols-4">
          <div><span>NETWORKS</span><strong>{networks.length}</strong><small>{networks.filter(n => n.environment === 'Mainnet').length} mainnets</small></div>
          <div><span>TRACKED EIPs</span><strong>{eips.length}</strong><small>{forks.length} fork groups</small></div>
          <div><span>VERIFIED CELLS</span><strong>{verified}</strong><small>Within the last 72 hours</small></div>
          <div><span>LAST SCAN</span><strong className="scan-time">{data?.generatedAt ? formatDate(data.generatedAt) : 'Pending'}</strong><small>Daily RPC refresh</small></div>
        </div>
      </section>

      <nav className="tabs" aria-label="Observatory views">{tabs.map(tab =>
        <a key={tab} href={'#' + tab.toLowerCase()} aria-current={route.tab === tab ? 'page' : undefined}>{tab}</a>
      )}<a className="export" href={latestPath} download>Download JSON ↓</a></nav>

      {error && <p role="alert">The latest snapshot could not be loaded. <button onClick={() => location.reload()}>Retry</button></p>}
      {!data && !error && <p role="status">Loading the latest snapshot…</p>}
      {matrix && <>
        <div className="toolbar flex flex-wrap items-end justify-between gap-4">
          <div><h2>{route.tab === 'Hardforks' ? 'Hardfork coverage' : 'EIP support matrix'}</h2>
            <p>{route.tab === 'Hardforks' ? 'Verified / tracked EIPs · select a cell to see coverage and evidence.' : 'Select a cell for block, probe and source evidence.'}</p></div>
          <div className="flex flex-wrap gap-2">
            <input aria-label="Filter networks" placeholder="Filter networks…" value={query} onChange={e => setQuery(e.target.value)} />
            <select aria-label="Network environment" value={environment} onChange={e => setEnvironment(e.target.value)}>
              {['All networks', 'Mainnet', 'Testnet'].map(value => <option key={value}>{value}</option>)}
            </select>
          </div>
        </div>
        <div className="table-wrap" tabIndex={0} aria-label="Scrollable protocol matrix">
          <table>
            <thead><tr><th scope="col">Network</th>
              {route.tab === 'Hardforks' ? forks.map(fork =>
                <th scope="col" key={fork.id}><a href={fork.source}>{fork.name} ↗</a><small>{fork.ids.length} listed · {fork.date ?? 'Preview'}</small></th>
              ) : eips.map(eip => <th scope="col" key={eip.id}><a href={spec(eip.id)}>EIP-{eip.id} ↗</a><small>{eip.name}</small></th>)}
            </tr></thead>
            <tbody>{visible.map(network => {
              const selected = route.cell.startsWith(network.id + ':') ? route.cell.split(':')[1] : ''
              const fork = forks.find(item => item.id === selected)
              const detail = fork ? eips.filter(eip => (fork.ids as readonly number[]).includes(eip.id)) : eips.filter(eip => String(eip.id) === selected)
              return <Fragment key={network.id}>
                <tr><th scope="row"><span>{network.name}</span><small>{network.kind} · {network.environment} · {network.chainId}</small></th>
                  {route.tab === 'Hardforks' ? forks.map(f => {
                    const tracked = eips.filter(eip => (f.ids as readonly number[]).includes(eip.id))
                    const rows = tracked.map(eip => result(network, eip.id))
                    const count = rows.filter(item => item?.status === 'supported' && !stale(item)).length
                    const link = `${prefix}/${network.id}:${f.id}`
                    return <td key={f.id}><a className="cell" href={selected === f.id ? prefix : link} aria-expanded={selected === f.id}>
                      {tracked.length ? <><strong>{count}</strong><span> / {tracked.length}</span>
                        <small>{rows.some(item => item?.early) ? 'Early adoption' : rows.some(item => item?.status === 'modified') ? 'Modified behavior' : rows.some(item => !item || item.status === 'unknown') ? 'Evidence pending' : 'View evidence'}</small></> : <span>Untracked</span>}
                    </a></td>
                  }) : eips.map(eip => <td key={eip.id}><a className="cell" aria-label={`${network.name} EIP-${eip.id}: ${labels[result(network, eip.id)?.status ?? 'unknown']}`} aria-expanded={selected === String(eip.id)} href={selected === String(eip.id) ? prefix : `${prefix}/${network.id}:${eip.id}`}><Badge result={result(network, eip.id)} /></a></td>)}
                </tr>
                {selected && <tr className="expanded"><td colSpan={route.tab === 'Hardforks' ? forks.length + 1 : eips.length + 1}>
                  {fork && <p className="coverage">{fork.name} · Tracked {detail.length} of {fork.ids.length} listed EIPs. {fork.ids.length > detail.length && `Untracked: ${fork.ids.filter(id => !detail.some(eip => eip.id === id)).map(id => 'EIP-' + id).join(', ')}.`}</p>}
                  {detail.map(eip => <Detail key={eip.id} network={network} id={eip.id} result={result(network, eip.id)} />)}
                </td></tr>}
              </Fragment>
            })}</tbody>
          </table>
          {!visible.length && <p className="empty">No networks match these filters.</p>}
        </div>
        <div className="legend">{Object.entries(labels).map(([key, value]) => <span key={key} className={'badge ' + key}>{symbols[key as Status]} {value}</span>)}<span className="early">Early</span><span className="early">Stale</span></div>
      </>}

      {route.tab === 'Changes' && <div className="method"><h2>Change history</h2>
        {data && !data.history.length && <p>No status changes recorded yet.</p>}
        {data && [...data.history].reverse().map((event, index) =>
          <article className="event" key={index}>
            <time>{formatDate(event.time)}</time>
            <a href={`#eips/${event.network}:${event.eip}`}>{networks.find(n => n.id === event.network)?.name} · EIP-{event.eip}</a>
            <span>{labels[event.from]} → {labels[event.to]} {event.early && '· Early adoption'}</span>
            <a href={`${base}data/snapshots/${event.snapshot}.json`}>Evidence snapshot ↗</a>
          </article>)}
      </div>}
      {route.tab === 'Methodology' && <Methodology />}
    </main>
    <footer className="frame footer"><span>EVM Observatory</span><a href={repository}>Open source ↗</a></footer>
  </>
}

createRoot(document.getElementById('root')!).render(<App />)
