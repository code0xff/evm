import { http, numberToHex } from 'viem'
import { z } from 'zod'
import type { Network } from '../src/catalog'

const quantity = z.string().regex(/^0x[0-9a-f]+$/i).transform(value => BigInt(value))
const hash = z.string().regex(/^0x[0-9a-f]{64}$/i).transform(value => value as `0x${string}`)
const headerSchema = z.object({
  number: quantity, hash, parentHash: hash, timestamp: quantity,
  baseFeePerGas: quantity.nullish(), parentBeaconBlockRoot: hash.nullish(),
})
export type Header = z.infer<typeof headerSchema>

export function rpc(endpoint: string) {
  const transport = http(endpoint, {
    timeout: 8_000, retryCount: 0, fetchOptions: { redirect: 'error' },
  })({})
  return async (method: string, params: unknown[]) => transport.request({ method, params })
}
export type Rpc = ReturnType<typeof rpc>

export function block(request: Rpc, tag: string) {
  return request('eth_getBlockByNumber', [tag, false]).then(value => headerSchema.parse(value))
}

export async function anchor(request: Rpc, network: Network) {
  const chainId = quantity.parse(await request('eth_chainId', []))
  if (chainId !== BigInt(network.chainId)) throw new Error('RPC chain ID mismatch')
  const genesis = await block(request, '0x0').catch(() => null)
  if (network.genesis && genesis?.hash !== network.genesis) throw new Error('RPC genesis mismatch')
  const finalized = network.id === 'ethereum' ? await block(request, 'finalized').catch(() => null) : null
  if (finalized) return { header: finalized, genesisHash: genesis?.hash }
  const tip = await block(request, 'latest')
  return { header: await block(request, numberToHex(tip.number > 32n ? tip.number - 32n : 0n)), genesisHash: genesis?.hash }
}

export function rpcIssue(error: unknown) {
  const message = error instanceof Error ? error.message : ''
  if (message === 'RPC chain ID mismatch' || message === 'RPC genesis mismatch') return message
  if (/invalid opcode|undefined instruction|opcode not defined|not ?activated|opcode not found/i.test(message)) return 'Invalid opcode'
  if (/timed? out|timeout/i.test(message)) return 'RPC timeout'
  if (/429|rate limit/i.test(message)) return 'RPC rate limited'
  return 'RPC request failed or response was invalid'
}
