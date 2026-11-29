import { spawnSync } from 'node:child_process'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { networks } from '../src/catalog'
import { snapshot, type Snapshot } from '../src/model'
import { rpc } from './rpc'
import { retain, verify } from './verify'

const root = process.env.OBS_DATA_DIR ?? 'public/data'
const latest = `${root}/latest.json`
const head = spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' })
const revision = head.status === 0 ? head.stdout.trim() : undefined
const now = new Date().toISOString()
const id = now.replace(/[:.]/g, '-')
const previous = snapshot.parse(JSON.parse(await readFile(latest, 'utf8').catch(error => {
  if (error.code === 'ENOENT') return '{"version":1,"generatedAt":null,"assessments":[],"history":[]}'
  throw error
})))
const changes = [...previous.history]
const assessments = (await Promise.all(networks.map(network => verify(network, now, rpc)))).flat().map(result => {
  const last = previous.assessments.find(item => item.network === result.network && item.eip === result.eip)
  const current = retain(last, result)
  if ((last?.status ?? 'unknown') !== current.status || Boolean(last?.early) !== current.early) {
    changes.push({ time: now, network: result.network, eip: result.eip, from: last?.status ?? 'unknown',
      to: current.status, early: current.early, snapshot: id })
  }
  return current
})
const data: Snapshot = snapshot.parse({ version: 1, generatedAt: now, revision, assessments, history: changes })
const json = JSON.stringify(data, null, 2) + '\n'
if (changes.length !== previous.history.length) {
  await mkdir(`${root}/snapshots`, { recursive: true })
  await writeFile(`${root}/snapshots/${id}.json`, json, { flag: 'wx' })
}
await writeFile(`${latest}.tmp`, json)
await rename(`${latest}.tmp`, latest)
console.table(networks.map(network => {
  const rows = assessments.filter(item => item.network === network.id)
  return { network: network.name, current: rows.filter(item => item.observedAt === now).length,
    retained: rows.filter(item => item.observedAt && item.observedAt !== now).length,
    unknown: rows.filter(item => item.status === 'unknown').length }
}))
if (!assessments.some(item => item.observedAt)) process.exitCode = 2
