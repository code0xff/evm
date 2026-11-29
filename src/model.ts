import { z } from 'zod'
import { eips, networks } from './catalog'

const iso = z.iso.datetime()
const hex = z.string().regex(/^0x(?:[0-9a-f]{2})*$/i)
const hash = z.string().regex(/^0x[0-9a-f]{64}$/i)
export const status = z.enum(['supported', 'partial', 'modified', 'unsupported', 'unknown'])
export type Status = z.infer<typeof status>

export const evidence = z.object({
  method: z.enum(['eth_call', 'eth_getTransactionReceipt', 'source_review']),
  endpoint: z.url().optional(),
  block: z.string().regex(/^\d+$/).optional(),
  blockHash: hash.optional(),
  genesisHash: hash.optional(),
  txHash: hash.optional(),
  source: z.url().optional(),
  input: hex.optional(),
  gasPrice: z.string().regex(/^0x[0-9a-f]+$/i).optional(),
  to: hex.optional(),
  expected: z.string(),
  actual: z.string(),
  note: z.string(),
})

export const assessment = z.object({
  network: z.string(),
  eip: z.number().int(),
  status,
  observedAt: iso.nullable(),
  attemptedAt: iso,
  issue: z.string().nullable(),
  early: z.boolean(),
  evidence: z.array(evidence),
})

const event = z.object({
  time: iso, network: z.string(), eip: z.number().int(),
  from: status, to: status, early: z.boolean(), snapshot: z.string(),
})
export const snapshot = z.object({
  version: z.literal(1),
  generatedAt: iso.nullable(),
  revision: z.string().optional(),
  assessments: z.array(assessment),
  history: z.array(event),
}).superRefine((data, ctx) => {
  const keys = new Set<string>()
  for (const result of data.assessments) {
    const key = `${result.network}/${result.eip}`
    if (keys.has(key) || !networks.some(n => n.id === result.network) || !eips.some(e => e.id === result.eip)) {
      ctx.addIssue({ code: 'custom', message: `Invalid assessment key: ${key}` })
    }
    if (result.status !== 'unknown' && (!result.observedAt || !result.evidence.some(item => item.method !== 'source_review'))) {
      ctx.addIssue({ code: 'custom', message: `Missing live evidence: ${key}` })
    }
    keys.add(key)
  }
})
export type Snapshot = z.infer<typeof snapshot>
export type Assessment = z.infer<typeof assessment>
export type Evidence = z.infer<typeof evidence>

export function stale(result?: Assessment, now = Date.now()) {
  return Boolean(result?.observedAt && now - Date.parse(result.observedAt) > 72 * 3600_000)
}
