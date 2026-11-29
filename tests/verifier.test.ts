import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { test } from 'node:test'
import { setTimeout as sleep } from 'node:timers/promises'
import { numberToHex } from 'viem'
import { networks } from '../src/catalog'
import { snapshot, stale, type Assessment } from '../src/model'
import { callParams, cases } from '../scripts/probes'
import { anchor, block, rpc } from '../scripts/rpc'
import { retain } from '../scripts/verify'

async function anvil(hardfork: string, port: number, verify: (request: ReturnType<typeof rpc>) => Promise<void>) {
  const process = spawn('anvil', ['--hardfork', hardfork, '--port', String(port), '--host', '127.0.0.1', '--silent'])
  const exit = once(process, 'exit')
  let stderr = ''
  process.stderr.on('data', data => { stderr += data })
  const request = rpc(`http://127.0.0.1:${port}`)
  try {
    for (let i = 0; i < 60; i++) {
      if (process.exitCode !== null) throw new Error(stderr || 'Anvil exited')
      const ready = await request('eth_chainId', []).then(() => true, () => false)
      if (ready) return await verify(request)
      await sleep(100)
    }
    throw new Error('Anvil did not become ready')
  } finally {
    process.kill()
    await exit
  }
}

test('Osaka executes the canonical bytecode and precompile vectors', { timeout: 15_000 }, async () => {
  await anvil('osaka', 18545, async request => {
    const header = await block(request, 'latest')
    assert.ok(header.baseFeePerGas)
    for (const id of [3198, 3855, 1153, 5656, 2537, 7939, 7951]) {
      for (const vector of cases(id, header.baseFeePerGas)) {
        for (const input of [vector.control, vector.probe]) {
          const result = await request('eth_call', callParams(input, numberToHex(header.number)))
          assert.equal(result, vector.expected, `${id}: ${vector.name}`)
        }
      }
    }
  })
})

test('London accepts the control and rejects PUSH0 before Shanghai', { timeout: 15_000 }, async () => {
  await anvil('london', 18546, async request => {
    const [vector] = cases(3855)
    assert.equal(await request('eth_call', [vector.control, 'latest']), vector.expected)
    await assert.rejects(request('eth_call', [vector.probe, 'latest']), /opcode|PUSH0|NotActivated/i)
  })
})

test('Endpoint with the wrong chain ID fails identity verification', async () => {
  await assert.rejects(anchor(async () => '0x2', networks[0]), /chain ID mismatch/)
})

test('A failed recheck retains the previous status, time and evidence', () => {
  const former: Assessment = {
    network: 'ethereum', eip: 3855, status: 'supported', early: false, issue: null,
    observedAt: '2026-11-20T00:00:00.000Z', attemptedAt: '2026-11-20T00:00:00.000Z',
    evidence: [{ method: 'eth_call', expected: '0x', actual: '0x', note: 'Unit-test fixture' }],
  }
  const failure: Assessment = {
    ...former, status: 'unknown', issue: 'RPC timeout', evidence: [],
    observedAt: null, attemptedAt: '2026-11-24T00:00:00.000Z',
  }
  const retained = retain(former, failure)
  assert.equal(retained.observedAt, former.observedAt)
  assert.equal(retained.attemptedAt, failure.attemptedAt)
  assert.equal(retained.issue, failure.issue)
  assert.deepEqual(retained.evidence, former.evidence)
  assert.equal(stale(retained, Date.parse(retained.attemptedAt)), true)
})

test('Snapshot validation rejects a fabricated positive without live evidence', () => {
  assert.equal(snapshot.safeParse({
    version: 1, generatedAt: null, history: [],
    assessments: [{ network: 'ethereum', eip: 3855, status: 'supported',
      observedAt: null, attemptedAt: '2026-11-24T00:00:00.000Z', issue: null, early: false, evidence: [] }],
  }).success, false)
})
