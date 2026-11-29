import { numberToHex, type Hex } from 'viem'

export type Input = { data: Hex; to?: Hex; gasPrice?: Hex }
export const simulationSender = '0x000000000000000000000000000000000000dead'
export const simulationBalance = '0x1000000000000000000000000'

export function callParams(input: Input, block: string) {
  const transaction = { ...input, gas: '0x30d40' }
  return input.gasPrice ? [{ ...transaction, from: simulationSender }, block,
    { [simulationSender]: { balance: simulationBalance } }] : [transaction, block]
}
export type Case = { name: string; control: Input; probe: Input; expected: Hex }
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

export function cases(eip: number, baseFee?: bigint): Case[] {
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
        expected: identity }]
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
    default: return []
  }
}
