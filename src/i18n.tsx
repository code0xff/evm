import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

const en = {
  'tab.hardforks': 'Hardforks',
  'tab.eips': 'EIPs',
  'tab.changes': 'Changes',
  'tab.methodology': 'Methodology',
  'head.hardforks.title': 'Hardfork coverage',
  'head.hardforks.lead': 'Verified EIPs out of the tracked EIPs in each Ethereum hardfork, per network. Select a cell to open its evidence.',
  'head.eips.title': 'EIP support matrix',
  'head.eips.lead': 'Each tracked EIP probed on each network against a pinned block. Select a cell for the block, probe input and result.',
  'head.changes.title': 'Change history',
  'head.changes.lead': 'Every status transition the daily scan has recorded, newest first, with the evidence snapshot it was based on.',
  'head.methodology.title': 'Methodology',
  'head.methodology.lead': 'How the scanner pins blocks, runs probes and turns RPC responses into a status.',

  'nav.views': 'Views',
  'nav.download': 'Download latest JSON',
  'nav.theme': 'Toggle theme',
  'nav.source': 'Source on GitHub',
  'locale.label': 'Language',

  'scan.loading': 'Loading snapshot',
  'scan.failed': 'Snapshot unavailable',
  'scan.at': 'Scanned {time} · refreshed daily',
  'error.load': 'The latest snapshot could not be loaded.',
  'error.retry': 'Retry',

  'stat.networks': 'Networks',
  'stat.networks.sub': '{main} mainnet · {test} testnet',
  'stat.eips': 'Tracked EIPs',
  'stat.eips.sub': 'across {n} hardforks',
  'stat.verified': 'Verified results',
  'stat.verified.sub': 'fresh within 72 hours',
  'stat.changes': 'Status changes',
  'stat.changes.sub': 'recorded since launch',

  'matrix.hardforks': 'Verified / tracked EIPs per fork',
  'matrix.eips': 'Status per network and EIP',
  'matrix.count': '{shown} of {total} networks',
  'matrix.filter': 'Filter networks',
  'matrix.env': 'Environment',
  'env.All': 'All',
  'env.Mainnet': 'Mainnet',
  'env.Testnet': 'Testnet',
  'matrix.scroll': 'Scrollable matrix',
  'matrix.network': 'Network',
  'matrix.unscheduled': 'not scheduled',
  'matrix.tracked': '{n}/{total} tracked',
  'matrix.none': 'No tracked EIPs',
  'matrix.empty': 'No networks match these filters.',
  'matrix.testnet': 'testnet',
  'matrix.cell': '{network} {fork}: {n} of {total} verified',
  'legend.early': 'before Ethereum',
  'legend.stale': 'older than 72h',

  'sum.early': 'Early adoption',
  'sum.modified': 'Modified behavior',
  'sum.unsupported': '{n} unsupported',
  'sum.inactive': 'Not activated',
  'sum.pending': 'Evidence pending',
  'sum.partial': '{n} partial',
  'sum.stale': 'Stale',
  'sum.all': 'All verified',

  'status.supported': 'Verified',
  'status.partial': 'Partial',
  'status.modified': 'Modified',
  'status.unsupported': 'Unsupported',
  'status.unknown': 'Unknown',
  'tag.early': 'Early',
  'tag.early.title': 'Adopted before Ethereum mainnet',
  'tag.stale': 'Stale',
  'tag.stale.title': 'Last conclusive observation is older than 72 hours',

  'detail.close': 'Close evidence',
  'detail.chain': '{kind} · chain {id}',
  'detail.tracks': 'Tracks {n} of {total} EIPs in {fork}.',
  'detail.untracked': 'Not probed:',
  'detail.spec': 'Specification ↗',
  'detail.report': 'Report a correction ↗',
  'detail.observed': 'Last conclusive {time}',
  'detail.never': 'No conclusive observation yet',
  'detail.attempt': ' · last attempt {time}',
  'detail.inactive': '{fork} has not activated on Ethereum mainnet, so no evidence is expected yet.',
  'detail.rawNote': 'Evidence notes and issues are recorded by the scanner in English.',
  'ev.method': 'Method',
  'ev.endpoint': 'Endpoint',
  'ev.block': 'Block',
  'ev.tx': 'Tx',
  'ev.to': 'To',
  'ev.gas': 'Gas price',
  'ev.input': 'Input',
  'ev.expected': 'Expected',
  'ev.observed': 'Observed',
  'ev.source': 'Source',
  'ev.docs': 'Official documentation ↗',

  'changes.title': 'Status transitions',
  'changes.count': '{n} events',
  'changes.empty': 'No status changes recorded yet.',
  'changes.snapshot': 'snapshot ↗',

  'm.probes.t': 'Read-only RPC probes',
  'm.probes.b': 'The scanner checks the chain ID, pins a block and rechecks its hash after the probes run. Ethereum and Sepolia use the finalized block, falling back to a 32-block depth; other networks use a 32-block depth from the RPC tip. Each opcode or precompile probe is paired with a control call that must return the expected bytes first, so a failing RPC cannot pass as a missing feature.',
  'm.sys.t': 'System contracts and delegation',
  'm.sys.b': 'EIP-4788 and EIP-2935 read the beacon roots and history contracts at the pinned block and must return the exact parent beacon root and parent hash from that block header. Empty return data means the contract is absent. EIP-7702 calls a fixed test EOA with a signed authorization and a state override for the delegate code; an RPC that drops the authorization returns empty data, which stays Unknown.',
  'm.logs.t': 'Native transfer logs',
  'm.logs.b': 'EIP-7708 is checked by searching the last 64 blocks for a Transfer log from the system address and confirming it in a canonical receipt. A bounded search cannot prove absence, so an empty result stays Unknown.',
  'm.status.t': 'Statuses',
  'm.status.b': 'Verified means every tracked vector passed. Partial means only a subset of the EIP is covered by vectors: EIP-2537 checks G1 addition at infinity, EIP-4844 checks the BLOBHASH opcode without blob transactions, EIP-7951 checks a valid signature, malformed input and the gas stipend. Modified means behavior that differs from Ethereum, backed by a distinguishing observation or official documentation. Unsupported requires negative results from at least two endpoint hosts. Unknown covers missing samples, provider errors and conflicts.',
  'm.stale.t': 'Staleness',
  'm.stale.b': 'A failed rerun keeps the last conclusive observation and shows the failure beside it. A result is marked Stale 72 hours after its last conclusive observation and no longer counts as verified.',
  'm.fork.t': 'Fork coverage',
  'm.fork.b': "The hardfork count is verified EIPs over tracked EIPs in that fork; partial results do not count. The header shows how many of the fork's EIPs are tracked at all. Consensus-layer and networking EIPs cannot be probed over JSON-RPC and stay untracked. Glamsterdam membership follows a preview list and can change.",
  'm.early.t': 'Early adoption',
  'm.early.b': 'Early marks a network that activated an EIP before Ethereum mainnet. It requires a live observation and a dated or genesis-linked source.',
  'm.repro.pre': 'Exact',
  'm.repro.post': 'parameters for reproducing any result are in the',

  'footer.tagline': 'EVM Observatory · public RPC evidence, no backend',
  'footer.source': 'Open source ↗',
  'footer.report': 'Report a correction',
  'm.report.t': 'Corrections',
  'm.report.b': 'The scanner can be wrong: an RPC provider may misbehave, a vector may miss an edge case, or a fork list may change. If a status looks wrong, open a correction issue with a verifiable source or an eth_call result. Every evidence panel links to a pre-filled form.',
}
export type Key = keyof typeof en

const ko: Record<Key, string> = {
  'tab.hardforks': '하드포크',
  'tab.eips': 'EIP',
  'tab.changes': '변경 이력',
  'tab.methodology': '검증 방법',
  'head.hardforks.title': '하드포크 지원 현황',
  'head.hardforks.lead': '네트워크별로 각 이더리움 하드포크에서 추적 중인 EIP 가운데 검증된 수입니다. 셀을 선택하면 근거를 볼 수 있습니다.',
  'head.eips.title': 'EIP 지원 매트릭스',
  'head.eips.lead': '추적 중인 각 EIP를 네트워크마다 고정된 블록에서 프로브한 결과입니다. 셀을 선택하면 블록, 프로브 입력, 결과를 볼 수 있습니다.',
  'head.changes.title': '변경 이력',
  'head.changes.lead': '일일 스캔이 기록한 상태 변화를 최신순으로, 근거가 된 증거 스냅샷과 함께 보여 줍니다.',
  'head.methodology.title': '검증 방법',
  'head.methodology.lead': '스캐너가 블록을 고정하고 프로브를 실행해 RPC 응답을 상태로 판정하는 방식입니다.',

  'nav.views': '보기',
  'nav.download': '최신 JSON 다운로드',
  'nav.theme': '테마 전환',
  'nav.source': 'GitHub 소스',
  'locale.label': '언어',

  'scan.loading': '스냅샷 불러오는 중',
  'scan.failed': '스냅샷을 불러올 수 없음',
  'scan.at': '{time} 스캔 · 매일 갱신',
  'error.load': '최신 스냅샷을 불러오지 못했습니다.',
  'error.retry': '다시 시도',

  'stat.networks': '네트워크',
  'stat.networks.sub': '메인넷 {main} · 테스트넷 {test}',
  'stat.eips': '추적 EIP',
  'stat.eips.sub': '하드포크 {n}개에 걸침',
  'stat.verified': '검증된 결과',
  'stat.verified.sub': '72시간 이내 관측',
  'stat.changes': '상태 변경',
  'stat.changes.sub': '출시 이후 기록',

  'matrix.hardforks': '포크별 검증 / 추적 EIP',
  'matrix.eips': '네트워크·EIP별 상태',
  'matrix.count': '네트워크 {total}개 중 {shown}개',
  'matrix.filter': '네트워크 검색',
  'matrix.env': '환경',
  'env.All': '전체',
  'env.Mainnet': '메인넷',
  'env.Testnet': '테스트넷',
  'matrix.scroll': '스크롤 가능한 매트릭스',
  'matrix.network': '네트워크',
  'matrix.unscheduled': '일정 미정',
  'matrix.tracked': '{total}개 중 {n}개 추적',
  'matrix.none': '추적 EIP 없음',
  'matrix.empty': '조건에 맞는 네트워크가 없습니다.',
  'matrix.testnet': '테스트넷',
  'matrix.cell': '{network} {fork}: {total}개 중 {n}개 검증',
  'legend.early': '이더리움보다 먼저',
  'legend.stale': '72시간 경과',

  'sum.early': '선제 도입',
  'sum.modified': '동작 변형',
  'sum.unsupported': '미지원 {n}개',
  'sum.inactive': '미활성화',
  'sum.pending': '근거 대기',
  'sum.partial': '부분 {n}개',
  'sum.stale': '오래됨',
  'sum.all': '모두 검증',

  'status.supported': '검증됨',
  'status.partial': '부분',
  'status.modified': '변형',
  'status.unsupported': '미지원',
  'status.unknown': '알 수 없음',
  'tag.early': '선제',
  'tag.early.title': '이더리움 메인넷보다 먼저 도입',
  'tag.stale': '오래됨',
  'tag.stale.title': '마지막 확정 관측이 72시간보다 오래됨',

  'detail.close': '근거 닫기',
  'detail.chain': '{kind} · 체인 {id}',
  'detail.tracks': '{fork}의 EIP {total}개 중 {n}개를 추적합니다.',
  'detail.untracked': '프로브하지 않음:',
  'detail.spec': '명세 ↗',
  'detail.report': '정정 요청 ↗',
  'detail.observed': '마지막 확정 관측 {time}',
  'detail.never': '아직 확정된 관측 없음',
  'detail.attempt': ' · 마지막 시도 {time}',
  'detail.inactive': '{fork}는 이더리움 메인넷에서 아직 활성화되지 않아 근거가 나올 수 없습니다.',
  'detail.rawNote': '증거 메모와 오류 메시지는 스캐너가 영어로 기록합니다.',
  'ev.method': '메서드',
  'ev.endpoint': '엔드포인트',
  'ev.block': '블록',
  'ev.tx': '트랜잭션',
  'ev.to': 'To',
  'ev.gas': '가스 가격',
  'ev.input': '입력',
  'ev.expected': '기대값',
  'ev.observed': '관측값',
  'ev.source': '출처',
  'ev.docs': '공식 문서 ↗',

  'changes.title': '상태 전이',
  'changes.count': '이벤트 {n}건',
  'changes.empty': '아직 기록된 상태 변경이 없습니다.',
  'changes.snapshot': '스냅샷 ↗',

  'm.probes.t': '읽기 전용 RPC 프로브',
  'm.probes.b': '스캐너는 체인 ID를 확인하고 블록을 고정한 뒤, 프로브가 끝나면 그 블록의 해시를 다시 확인합니다. 이더리움과 Sepolia는 finalized 블록을 쓰고 없으면 32블록 깊이로 대체하며, 다른 네트워크는 RPC 최신 블록에서 32블록 깊이를 씁니다. 각 옵코드·프리컴파일 프로브에는 먼저 기대한 바이트를 돌려줘야 하는 대조 호출이 붙어 있어서, RPC 장애가 기능 부재로 판정되지 않습니다.',
  'm.sys.t': '시스템 컨트랙트와 위임',
  'm.sys.b': 'EIP-4788과 EIP-2935는 고정한 블록에서 비콘 루트 컨트랙트와 히스토리 컨트랙트를 읽어, 그 블록 헤더의 부모 비콘 루트와 부모 해시를 정확히 돌려줘야 합니다. 빈 응답은 컨트랙트가 없다는 뜻입니다. EIP-7702는 서명된 위임과 상태 오버라이드로 넣은 위임 코드를 가지고 고정된 테스트 EOA를 호출합니다. 위임 정보를 무시하는 RPC도 빈 응답을 돌려주므로 이 경우는 알 수 없음으로 남습니다.',
  'm.logs.t': '네이티브 전송 로그',
  'm.logs.b': 'EIP-7708은 최근 64블록에서 시스템 주소가 낸 Transfer 로그를 찾고, 이를 정규 체인의 영수증으로 확인합니다. 범위가 제한된 검색으로는 부재를 증명할 수 없으므로 찾지 못하면 알 수 없음으로 남습니다.',
  'm.status.t': '상태',
  'm.status.b': '검증됨은 추적하는 벡터가 모두 통과했다는 뜻입니다. 부분은 EIP의 일부만 벡터로 다룬다는 뜻으로, EIP-2537은 무한원점의 G1 덧셈을, EIP-4844는 블롭 트랜잭션 없이 BLOBHASH 옵코드만, EIP-7951은 유효 서명·잘못된 입력·가스 스티펜드를 확인합니다. 변형은 이더리움과 다른 동작이 구별 가능한 관측이나 공식 문서로 뒷받침되는 경우입니다. 미지원은 최소 두 엔드포인트 호스트에서 부정 결과가 나와야 합니다. 알 수 없음은 표본 부족, 제공자 오류, 결과 충돌을 포함합니다.',
  'm.stale.t': '오래된 결과',
  'm.stale.b': '재실행이 실패해도 마지막 확정 관측은 유지되고, 실패 내용이 함께 표시됩니다. 마지막 확정 관측 후 72시간이 지나면 오래됨으로 표시되며 검증 수에서 빠집니다.',
  'm.fork.t': '포크 커버리지',
  'm.fork.b': '하드포크 숫자는 해당 포크에서 추적하는 EIP 가운데 검증된 수이며, 부분 결과는 세지 않습니다. 헤더에는 포크의 EIP 중 몇 개를 추적하는지 표시됩니다. 합의 계층·네트워킹 EIP는 JSON-RPC로 프로브할 수 없어 추적하지 않습니다. Glamsterdam 구성은 프리뷰 목록을 따르며 바뀔 수 있습니다.',
  'm.early.t': '선제 도입',
  'm.early.b': '선제는 이더리움 메인넷보다 먼저 EIP를 활성화한 네트워크를 표시합니다. 실시간 관측과 날짜 또는 제네시스에 연결된 출처가 모두 필요합니다.',
  'm.repro.pre': '모든 결과를 재현하는 정확한',
  'm.repro.post': '파라미터는 다음 문서에 있습니다:',

  'footer.tagline': 'EVM Observatory · 공개 RPC 근거, 백엔드 없음',
  'footer.source': '오픈 소스 ↗',
  'footer.report': '정정 요청',
  'm.report.t': '정정 요청',
  'm.report.b': '스캐너도 틀릴 수 있습니다. RPC 제공자가 이상하게 응답하거나, 벡터가 예외 상황을 놓치거나, 포크 구성이 바뀔 수 있습니다. 상태가 틀려 보이면 확인 가능한 출처나 eth_call 결과를 붙여 정정 요청 이슈를 올려 주세요. 근거 패널마다 미리 채워진 양식으로 가는 링크가 있습니다.',
}

export const LOCALES = ['en', 'ko'] as const
export type Locale = (typeof LOCALES)[number]
export const LOCALE_LABEL: Record<Locale, string> = { en: 'EN', ko: '한국어' }
const DICTS: Record<Locale, Record<Key, string>> = { en, ko }
const STORE = 'evm-locale'

function detect(): Locale {
  try {
    const saved = localStorage.getItem(STORE)
    if (saved === 'en' || saved === 'ko') return saved
  } catch { /* private mode */ }
  return navigator.language?.toLowerCase().startsWith('ko') ? 'ko' : 'en'
}

export type Translate = (key: Key, vars?: Record<string, string | number>) => string
type Ctx = { locale: Locale; setLocale: (l: Locale) => void; t: Translate }
const I18n = createContext<Ctx | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(detect)
  useEffect(() => {
    try { localStorage.setItem(STORE, locale) } catch { /* private mode */ }
    document.documentElement.lang = locale
  }, [locale])
  const value = useMemo<Ctx>(() => ({
    locale, setLocale,
    t: (key, vars) => {
      let s = DICTS[locale][key] ?? en[key]
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v))
      return s
    },
  }), [locale])
  return <I18n.Provider value={value}>{children}</I18n.Provider>
}

export function useT() {
  const ctx = useContext(I18n)
  if (!ctx) throw new Error('useT must be used inside I18nProvider')
  return ctx
}

export function LocaleSwitch() {
  const { locale, setLocale, t } = useT()
  return (
    <div className="relative">
      <select value={locale} onChange={e => setLocale(e.target.value as Locale)} aria-label={t('locale.label')}
        className="h-7 appearance-none rounded-lg border-0 bg-transparent pr-6 pl-7 text-[12px] font-medium text-ink-400 transition-colors duration-[120ms] outline-none hover:bg-ink-800 hover:text-ink-100 focus-visible:bg-ink-800 focus-visible:text-ink-100">
        {LOCALES.map(l => <option key={l} value={l} className="bg-ink-900 text-ink-100">{LOCALE_LABEL[l]}</option>)}
      </select>
      <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"
        className="pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2 text-ink-400">
        <circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
      <svg viewBox="0 0 12 12" aria-hidden className="pointer-events-none absolute top-1/2 right-2 h-2.5 w-2.5 -translate-y-1/2 text-ink-400">
        <path d="M2.5 4.5 L6 8 L9.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  )
}
