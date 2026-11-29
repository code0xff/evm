import { numberToHex, type Hex } from 'viem'
import { z } from 'zod'
import { arcSource, eips, type Network } from '../src/catalog'
import type { Assessment, Evidence } from '../src/model'
import { callParams, cases, type Input } from './probes'
import { anchor, block, rpcIssue, type Header, type Rpc } from './rpc'

const output = z.string().regex(/^0x(?:[a-f0-9]{2})*$/i).max(4096)
const system = '0xfffffffffffffffffffffffffffffffffffffffe'
const transfer = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
const hash = z.string().regex(/^0x[0-9a-f]{64}$/i)
const logSchema = z.object({
  address: z.string(), topics: z.array(hash), data: hash,
  transactionHash: hash, blockHash: hash, blockNumber: z.string().regex(/^0x[0-9a-f]+$/i),
})
const receiptSchema = z.object({ logs: z.array(z.unknown()), blockHash: hash, transactionHash: hash })

async function nativeTransfer(request: Rpc, header: Header, context: EvidenceContext, network: Network) {
  const raw = await request('eth_getLogs', [{
    fromBlock: numberToHex(header.number > 63n ? header.number - 63n : 0n),
    toBlock: numberToHex(header.number), address: system, topics: [transfer],
  }])
  const logs = z.array(z.unknown()).max(20000).parse(raw)
  const match = logs.map(log => logSchema.safeParse(log)).find(item => item.success &&
    item.data.address.toLowerCase() === system && item.data.topics.length === 3 &&
    item.data.topics[0].toLowerCase() === transfer && BigInt(item.data.data) > 0n)
  if (!match?.success) return { evidence: [], issue: 'No matching system transfer in the sampled 64 blocks.' }
  const log = match.data
  const receipt = receiptSchema.parse(await request('eth_getTransactionReceipt', [log.transactionHash]))
  const receiptBlock = await block(request, log.blockNumber)
  if (receipt.transactionHash !== log.transactionHash || receipt.blockHash !== log.blockHash || receiptBlock.hash !== log.blockHash ||
    !receipt.logs.some(rawLog => {
      const item = logSchema.safeParse(rawLog)
      return item.success && item.data.address.toLowerCase() === system &&
        item.data.transactionHash === log.transactionHash && item.data.blockHash === log.blockHash &&
        item.data.data === log.data && item.data.topics.join() === log.topics.join()
    })) throw new Error('Receipt or canonical block mismatch')
  const arc = network.id === 'arc' || network.id === 'arc-testnet'
  const evidence: Evidence[] = [{
    ...context, block: receiptBlock.number.toString(), blockHash: log.blockHash,
    method: 'eth_getTransactionReceipt', txHash: log.transactionHash, to: system,
    expected: 'System emitter Transfer with 3 topics and nonzero amount',
    actual: JSON.stringify({ emitter: log.address, topics: log.topics, amount: BigInt(log.data).toString() }),
    note: 'Native transfer log observed in a canonical receipt',
  }]
  if (arc) evidence.push({
    method: 'source_review', source: arcSource,
    expected: 'Ethereum native asset: ETH',
    actual: 'Arc native asset: USDC; ERC-20 interface can emit a second Transfer',
    note: 'Arc documents mainnet adoption from genesis and testnet adoption from Zero5.',
  })
  if (network.id === 'arc') evidence.push({
    method: 'source_review',
    source: 'https://www.arc.io/pressroom/circle-launches-arc-mainnet-an-economic-operating-system-for-the-internet',
    expected: 'Ethereum mainnet activation of EIP-7708',
    actual: 'Arc public mainnet launched 2026-09-16',
    note: 'Dated adoption evidence for Arc mainnet',
  })
  return { evidence, issue: null, arc }
}

type EvidenceContext = Pick<Evidence, 'endpoint' | 'block' | 'blockHash' | 'genesisHash'>
type Outcome = 'pass' | 'negative' | 'difference' | 'inconclusive'
async function call(request: Rpc, input: Input, header: Header) {
  return output.parse(await request('eth_call', callParams(input, numberToHex(header.number)))).toLowerCase()
}

async function runCases(request: Rpc, header: Header, eip: number, context: EvidenceContext) {
  const results: Outcome[] = []
  const evidence: Evidence[] = []
  for (const test of cases(eip, header)) {
    let actual: string
    let outcome: Outcome
    try {
      const control = await call(request, test.control, header)
      if (control !== test.expected) {
        evidence.push({ ...context, method: 'eth_call', input: test.control.data, to: test.control.to, gasPrice: test.control.gasPrice,
          expected: test.expected, actual: control, note: `Control failed: ${test.name}` })
        results.push('inconclusive')
        continue
      }
    } catch (error) {
      evidence.push({ ...context, method: 'eth_call', input: test.control.data, to: test.control.to, gasPrice: test.control.gasPrice,
        expected: test.expected, actual: rpcIssue(error), note: `Control failed: ${test.name}` })
      results.push('inconclusive')
      continue
    }
    try {
      actual = await call(request, test.probe, header)
      outcome = actual === test.expected ? 'pass' : 'difference'
      if (eip === 7951 && test.probe.to && test.expected !== '0x' && actual === '0x') outcome = 'negative'
      if (test.emptyIsAbsent && actual === '0x') outcome = 'negative'
      else if (test.emptyInconclusive && actual === '0x') outcome = 'inconclusive'
      else if (test.exact === false && outcome !== 'negative') outcome = 'inconclusive'
    } catch (error) {
      actual = rpcIssue(error)
      outcome = actual === 'Invalid opcode' ? 'negative' : 'inconclusive'
    }
    results.push(outcome)
    evidence.push({ ...context, method: 'eth_call', input: test.probe.data, to: test.probe.to, gasPrice: test.probe.gasPrice,
      expected: test.expected, actual, note: `${test.name} · ${outcome}` })
  }
  return { results, evidence }
}

export async function verify(network: Network, now: string, connect: (url: string) => Rpc) {
  const assessments = new Map<number, Assessment>(eips.map(eip => [eip.id, {
    network: network.id, eip: eip.id, observedAt: null, attemptedAt: now,
    status: 'unknown', early: false, issue: 'No reachable endpoint supplied evidence.', evidence: [],
  }]))
  const negatives = new Map<number, Set<string>>()
  for (const endpoint of network.endpoints) {
    if ([...assessments.values()].every(item => item.status !== 'unknown')) break
    const request = connect(endpoint)
    try {
      const { header, genesisHash } = await anchor(request, network)
      const context = { endpoint, block: header.number.toString(), blockHash: header.hash, genesisHash }
      const pending: { item: Assessment; negative: boolean }[] = []
      for (const current of assessments.values()) {
        if (current.status !== 'unknown') continue
        const item = { ...current, evidence: [...current.evidence] }
        let negative = false
        if (item.eip === 7708) {
          try {
            const sample = await nativeTransfer(request, header, context, network)
            item.evidence.push(...sample.evidence)
            item.issue = sample.issue
            if (sample.evidence.length) {
              item.status = sample.arc ? 'modified' : 'partial'
              item.early = Boolean(sample.arc) && network.id === 'arc'
            }
          } catch (error) { item.issue = rpcIssue(error) }
        } else {
          const { results, evidence } = await runCases(request, header, item.eip, context)
          item.evidence.push(...evidence)
          const passes = results.filter(outcome => outcome === 'pass').length
          negative = item.eip === 7951
            ? results[0] === 'negative' && results[3] === 'difference' && evidence[3]?.actual === numberToHex(0, {size: 32})
            : results.length > 0 && results.every(outcome => outcome === 'negative')
          if (!results.length) item.issue = 'Pinned RPC block lacks the header field this probe needs.'
          else if (negative) item.issue = 'Negative result requires corroboration from a second endpoint.'
          else if (passes === results.length) {
            // EIP-7951's arithmetic edge cases require additional vectors.
            item.status = item.eip === 7951 || item.eip === 2537 || item.eip === 4844 ? 'partial' : 'supported'
            item.issue = null
          } else if (passes && results.includes('difference') && !results.includes('inconclusive')) {
            item.status = 'modified'
            item.issue = 'At least one verified vector differs from Ethereum.'
          } else if (passes && !results.includes('inconclusive')) {
            item.status = 'partial'
            item.issue = 'Only a subset of the vectors passed.'
          } else item.issue = 'RPC response did not establish protocol behavior.'
        }
        pending.push({ item, negative })
      }
      if ((await block(request, numberToHex(header.number))).hash !== header.hash) throw new Error('Pinned block changed')
      for (const { item, negative } of pending) {
        if (negative) {
          const providers = negatives.get(item.eip) ?? new Set()
          providers.add(new URL(endpoint).hostname)
          negatives.set(item.eip, providers)
          if (providers.size >= 2) {
            item.status = 'unsupported'
            item.issue = null
          }
        } else if (item.status !== 'unknown' && negatives.has(item.eip)) {
          item.status = 'unknown'
          item.issue = 'RPC endpoints returned conflicting evidence.'
        }
        if (item.status !== 'unknown') item.observedAt = now
        assessments.set(item.eip, item)
      }
    } catch (error) {
      for (const item of assessments.values()) {
        if (item.status === 'unknown' && !item.evidence.length) item.issue = rpcIssue(error)
      }
    }
  }
  return [...assessments.values()]
}

export function retain(last: Assessment | undefined, next: Assessment): Assessment {
  if (next.status !== 'unknown' || !last?.observedAt) return next
  return { ...last, attemptedAt: next.attemptedAt, issue: next.issue }
}
