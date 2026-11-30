import type { ReactNode } from 'react'
import type { Assessment, Status } from './model'
import { stale } from './model'
import { useT } from './i18n'

/** Shared control classes, after the Agent Economy Observatory: 28px controls, 8px radius. */
const ease = 'transition-colors duration-[120ms] ease-[cubic-bezier(0.2,0,0,1)]'
export const iconBtn = `inline-grid size-7 shrink-0 place-items-center rounded-lg text-ink-400 ${ease} hover:bg-ink-800 hover:text-ink-100`
export const navItem = (active: boolean) =>
  `inline-flex h-7 shrink-0 items-center rounded-lg px-3 text-[13px] ${ease} hover:bg-ink-800 hover:text-ink-100 ${active ? 'bg-ink-800 font-medium text-ink-100' : 'text-ink-400'}`
/** A held chip inverts: filled background, background-coloured text. */
export const chip = (on: boolean) =>
  `inline-flex h-7 shrink-0 items-center rounded-lg border px-2.5 text-[13px] ${ease} ${on ? 'border-ink-100 bg-ink-100 text-ink-950 hover:bg-ink-100 hover:text-ink-950' : 'border-ink-700 text-ink-400 hover:bg-ink-800 hover:text-ink-100'}`
export const label = 'font-mono text-[11px] tracking-[.035em] text-ink-400 uppercase'
export const link = 'underline decoration-ink-600 underline-offset-[3px] hover:decoration-ink-100'

export function Panel({ title, eyebrow, right, children, className = '', id, delay = 0 }: {
  title: string; eyebrow?: string; right?: ReactNode; children: ReactNode; className?: string; id?: string; delay?: number
}) {
  return (
    <section id={id} style={{ animationDelay: `${delay}s` }}
      className={`animate-rise relative overflow-hidden rounded-xl border border-ink-800 bg-ink-900 ${className}`}>
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-ink-800 px-4 py-3 sm:px-5">
        <div className="min-w-0">
          {eyebrow && <p className={`truncate ${label}`}>{eyebrow}</p>}
          <h2 className="text-[14px] font-medium text-ink-100">{title}</h2>
        </div>
        {right}
      </header>
      {children}
    </section>
  )
}

export function PageHead({ title, lead, status }: { title: string; lead: string; status?: ReactNode }) {
  return (
    <div key={title} className="animate-rise flex flex-col gap-3">
      {status}
      <h1 className="text-[clamp(24px,5vw,32px)] leading-tight font-medium tracking-[-.04em] text-ink-50">{title}</h1>
      <p className="max-w-[620px] text-[14px] text-ink-400">{lead}</p>
    </div>
  )
}

export function Stat({ name, value, sub }: { name: string; value: ReactNode; sub?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 px-4 py-4 sm:px-5">
      <span className={label}>{name}</span>
      <span className="truncate font-mono text-xl font-medium text-ink-50 sm:text-2xl">{value}</span>
      {sub && <span className="truncate text-[12px] text-ink-400">{sub}</span>}
    </div>
  )
}

export function Tag({ children, title }: { children: ReactNode; title?: string }) {
  return <span title={title} className="shrink-0 rounded-md border border-ink-700 px-1.5 font-mono text-[10px] leading-[16px] tracking-[.03em] whitespace-nowrap text-ink-300 uppercase">{children}</span>
}

const glyph: Record<Status, string> = { supported: '✓', partial: '◐', modified: '◇', unsupported: '×', unknown: '·' }
/** Status reads through glyph and luminance, never hue. */
const tone: Record<Status, string> = {
  supported: 'text-ink-50 font-medium', partial: 'text-ink-200', modified: 'text-ink-50 font-medium',
  unsupported: 'text-ink-400', unknown: 'text-ink-500',
}

export function StatusMark({ status }: { status: Status }) {
  const { t } = useT()
  return <span className={`inline-flex items-center gap-1.5 text-[13px] whitespace-nowrap ${tone[status]}`}>
    <span aria-hidden className="w-3 text-center font-mono">{glyph[status]}</span>{t(`status.${status}`)}
  </span>
}

export function Status({ result }: { result?: Assessment }) {
  const { t } = useT()
  return <span className="inline-flex flex-wrap items-center gap-1.5">
    <StatusMark status={result?.status ?? 'unknown'} />
    {result?.early && <Tag title={t('tag.early.title')}>{t('tag.early')}</Tag>}
    {stale(result) && <Tag title={t('tag.stale.title')}>{t('tag.stale')}</Tag>}
  </span>
}

export function Mark() {
  return (
    <svg viewBox="0 0 32 32" className="h-5 w-5 text-ink-100" fill="currentColor" aria-hidden>
      <path fillRule="evenodd" d="M16 3l11 6.5v13L16 29 5 22.5v-13Zm0 3.5L8 11.2v9.6l8 4.7 8-4.7v-9.6Z" />
      <circle cx="16" cy="16" r="3" />
    </svg>
  )
}

/** External-link mark drawn like the header icons, so it matches across fonts. */
export function Out() {
  return <svg viewBox="0 0 12 12" className="ml-0.5 inline-block h-[0.75em] w-[0.75em] shrink-0 align-[-0.05em] opacity-70" fill="none"
    stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 2.5h5.5V8M9.5 2.5 2.5 9.5" /></svg>
}

export const Icon = {
  github: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden><path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38l-.01-1.33c-2.23.48-2.7-1.07-2.7-1.07-.36-.93-.89-1.18-.89-1.18-.73-.5.05-.49.05-.49.8.06 1.23.83 1.23.83.72 1.23 1.88.88 2.34.67.07-.52.28-.88.51-1.08-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.03 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48l-.01 2.19c0 .21.14.46.55.38A8 8 0 0 0 8 0Z" /></svg>,
  download: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M8 2v8M4.5 6.5 8 10l3.5-3.5M3 13.5h10" /></svg>,
  moon: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden><path d="M13.2 9.6A5.6 5.6 0 0 1 6.4 2.8a5.6 5.6 0 1 0 6.8 6.8Z" fill="currentColor" /></svg>,
  sun: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden><circle cx="8" cy="8" r="3.1" fill="currentColor" /><g stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"><path d="M8 1.2v1.6M8 13.2v1.6M1.2 8h1.6M13.2 8h1.6" /><path d="M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1" /></g></svg>,
  close: <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden><path d="M4 4l8 8M12 4l-8 8" /></svg>,
  chev: <svg viewBox="0 0 16 16" className="chev h-3 w-3 shrink-0 transition-transform" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 3.5 10.5 8 6 12.5" /></svg>,
}
