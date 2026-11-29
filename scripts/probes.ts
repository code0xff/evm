import { keccak256, numberToHex, toHex, type Hex } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'

export type Authorization = { chainId: Hex; address: Hex; nonce: Hex; yParity: Hex; r: Hex; s: Hex }
export type Input = { data: Hex; to?: Hex; gasPrice?: Hex; authorizationList?: Authorization[]; override?: Record<string, { code?: Hex; nonce?: Hex; balance?: Hex }> }
export const simulationSender = '0x000000000000000000000000000000000000dead'
export const simulationBalance = '0x1000000000000000000000000'

export function callParams(input: Input, block: string) {
  const { override, ...rest } = input
  const transaction = { ...rest, gas: '0x989680' }
  const overrides = { ...override, ...(input.gasPrice ? { [simulationSender]: { balance: simulationBalance } } : {}) }
  const call = input.gasPrice ? { ...transaction, from: simulationSender } : transaction
  return Object.keys(overrides).length ? [call, block, overrides] : [call, block]
}
/**
 * `exact: false` marks a vector whose expected value the pinned header cannot supply; it can only
 * show absence (empty return data), never a pass. `emptyIsAbsent` reads empty return data from a
 * system contract or precompile address as "no code there", which is a negative result.
 */
export type Case = { name: string; control: Input; probe: Input; expected: Hex; exact?: boolean; emptyIsAbsent?: boolean; emptyInconclusive?: boolean }
export type ProbeHeader = { number: bigint; parentHash: Hex; timestamp: bigint; baseFeePerGas?: bigint | null; parentBeaconBlockRoot?: Hex | null }
export const word = (n: bigint) => numberToHex(n, { size: 32 })
const body = (ops: string): Input => ({ data: `0x${ops}60005260206000f3` })
const constant = (n: bigint) => body(`7f${word(n).slice(2)}`)
const check = (name: string, ops: string, expected: bigint): Case => ({
  name, control: constant(expected), probe: body(ops), expected: word(expected),
})
const generatorX = '6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'
const generatorY = '4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5'
// P-256 with private scalar 1, nonce 1 and message digest 1. Then R = G and s = 1 + R.x.
export const p256Input = `0x${word(1n).slice(2)}${generatorX}${word(BigInt(`0x${generatorX}`) + 1n).slice(2)}${generatorX}${generatorY}` as Hex
function p256Call(stipend: string): Input {
  // Copy the appended 160 bytes, STATICCALL 0x100, return RETURNDATASIZE.
  return {
    data: `0x60a060206000396020600060a0600061010061${stipend}fa503d60005260206000f3${p256Input.slice(2)}`,
  }
}

// EIP-7702: a fixed throwaway key delegates to a target whose code is supplied by state override.
// The authority's nonce is overridden to 0, so the signature never needs to change.
const delegate = privateKeyToAccount(keccak256(toHex('evm-observatory/eip-7702')))
export const delegationAuthority = delegate.address
export const delegationTarget = '0x00000000000000000000000000000000000beef0'
const signed = await delegate.signAuthorization({ address: delegationTarget, chainId: 0, nonce: 0 })
export const delegationAuthorization: Authorization = {
  chainId: '0x0', address: delegationTarget, nonce: '0x0',
  yParity: numberToHex(signed.yParity ?? 0), r: signed.r, s: signed.s,
}
const beaconRoots = '0x000F3df6D732807Ef1319fB7B8bB8522d0Beac02'
const historyStorage = '0x0000F90827F1C53a10cb7A02335B175320002935'

export function cases(eip: number, header?: ProbeHeader): Case[] {
  const baseFee = header?.baseFeePerGas ?? undefined
  switch (eip) {
    case 3198: {
      if (baseFee === undefined) return []
      const vector = check('BASEFEE equals pinned block header', '48', baseFee)
      // Clients may zero the EVM block base fee for free eth_call simulations.
      vector.control.gasPrice = vector.probe.gasPrice = numberToHex(baseFee)
      return [vector]
    }
    case 3855: return [check('PUSH0 returns a zero word', '5f', 0n)]
    case 1153: return [
      check('TLOAD of an unset slot', '602a5c', 0n),
      check('TSTORE then TLOAD the same slot', '602a60015d60015c', 42n),
    ]
    case 5656: return [
      check('MCOPY copies a word to a disjoint region', '602a6000526020600060205e602051', 42n),
      check('MCOPY handles overlapping regions', '61abcd6000526002601e601f5e600051', 0xababn),
    ]
    case 2537: {
      const identity = `0x${'00'.repeat(128)}` as Hex
      return [{ name: 'BLS12-381 G1 infinity plus infinity', control: { data: '0x60806000f3' },
        probe: { to: '0x000000000000000000000000000000000000000b', data: `0x${'00'.repeat(256)}` },
        expected: identity, emptyIsAbsent: true }]
    }
    case 7939: return [
      check('CLZ of zero', '60001e', 256n),
      check('CLZ of one', '60011e', 255n),
      check('CLZ of a word with the high bit set', '7f80' + '00'.repeat(31) + '1e', 0n),
    ]
    case 7951: return [
      { name: 'Valid P-256 signature', control: constant(1n), probe: { to: '0x0000000000000000000000000000000000000100', data: p256Input }, expected: word(1n) },
      { name: 'Short P-256 input returns no data', control: { data: '0x60006000f3' }, probe: { to: '0x0000000000000000000000000000000000000100', data: '0x01' }, expected: '0x' },
      { name: 'P-256 rejects a 3,450-gas stipend', control: constant(0n), probe: p256Call('0d7a'), expected: word(0n) },
      { name: 'P-256 accepts a 6,900-gas stipend', control: constant(32n), probe: p256Call('1af4'), expected: word(32n) },
    ]
    case 4844: return [check('BLOBHASH of index 0 without blobs', '600049', 0n)]
    case 4788: {
      if (!header) return []
      const root = header.parentBeaconBlockRoot
      // Without a header root there is nothing exact to compare; only an empty contract is conclusive.
      return [{ name: 'Beacon roots contract returns the header root', control: constant(root ? BigInt(root) : 0n),
        probe: { to: beaconRoots, data: word(header.timestamp) }, expected: root ?? word(0n),
        exact: Boolean(root), emptyIsAbsent: true }]
    }
    case 2935: {
      if (!header || header.number === 0n) return []
      return [{ name: 'History contract returns the parent hash', control: constant(BigInt(header.parentHash)),
        probe: { to: historyStorage, data: word(header.number - 1n) }, expected: header.parentHash, emptyIsAbsent: true }]
    }
    case 7702: return [{
      name: 'Call to a delegated EOA runs the delegate code', control: constant(42n),
      probe: { to: delegationAuthority, data: '0x', authorizationList: [delegationAuthorization],
        override: { [delegationTarget]: { code: '0x602a60005260206000f3' }, [delegationAuthority]: { nonce: '0x0' } } },
      // An RPC that drops authorizationList also returns empty data, so empty proves nothing.
      expected: word(42n), emptyInconclusive: true,
    }]
    default: return []
  }
}
