export const repository = 'https://github.com/code0xff/evm'
export const arcSource = 'https://www.arc.io/blog/indexing-and-simulating-arc-correctly'

export type Network = {
  id: string
  name: string
  chainId: number
  environment: 'Mainnet' | 'Testnet'
  kind: string
  explorer: string
  endpoints: readonly string[]
  genesis?: string
  /** Reads the finalized block instead of a fixed depth from the tip. */
  finalized?: boolean
}
export const networks: readonly Network[] = [
  { id: 'ethereum', name: 'Ethereum', chainId: 1, environment: 'Mainnet', kind: 'Reference L1', explorer: 'https://etherscan.io', endpoints: ['https://ethereum-rpc.publicnode.com', 'https://eth.drpc.org'], genesis: '0xd4e56740f876aef8c010b86a40d5f56745a118d0906a34e69aec8c0db1cb8fa3', finalized: true },
  { id: 'base', name: 'Base', chainId: 8453, environment: 'Mainnet', kind: 'OP Stack', explorer: 'https://basescan.org', endpoints: ['https://mainnet.base.org', 'https://base-rpc.publicnode.com'] },
  { id: 'arbitrum', name: 'Arbitrum One', chainId: 42161, environment: 'Mainnet', kind: 'Arbitrum Nitro', explorer: 'https://arbiscan.io', endpoints: ['https://arb1.arbitrum.io/rpc', 'https://arbitrum-one-rpc.publicnode.com'] },
  { id: 'optimism', name: 'OP Mainnet', chainId: 10, environment: 'Mainnet', kind: 'OP Stack', explorer: 'https://optimistic.etherscan.io', endpoints: ['https://mainnet.optimism.io', 'https://optimism-rpc.publicnode.com'] },
  { id: 'polygon', name: 'Polygon PoS', chainId: 137, environment: 'Mainnet', kind: 'Sidechain', explorer: 'https://polygonscan.com', endpoints: ['https://polygon-bor-rpc.publicnode.com', 'https://polygon.drpc.org'] },
  { id: 'avalanche', name: 'Avalanche C-Chain', chainId: 43114, environment: 'Mainnet', kind: 'Avalanche (coreth)', explorer: 'https://snowtrace.io', endpoints: ['https://api.avax.network/ext/bc/C/rpc', 'https://avalanche-c-chain-rpc.publicnode.com'] },
  { id: 'arc', name: 'Arc', chainId: 5042, environment: 'Mainnet', kind: 'EVM L1', explorer: 'https://arcexplorer.io', endpoints: ['https://rpc.mainnet.arc.io', 'https://arc-rpc.publicnode.com', 'https://arc.nodely.dev'] },
  { id: 'injective', name: 'Injective', chainId: 1776, environment: 'Mainnet', kind: 'Cosmos SDK L1', explorer: 'https://blockscout.injective.network', endpoints: ['https://sentry.evm-rpc.injective.network', 'https://injective-evm-rpc.publicnode.com'] },
  { id: 'sepolia', name: 'Sepolia', chainId: 11155111, environment: 'Testnet', kind: 'Reference L1', explorer: 'https://sepolia.etherscan.io', endpoints: ['https://ethereum-sepolia-rpc.publicnode.com', 'https://sepolia.gateway.tenderly.co'], genesis: '0x25a5cc106eea7138acab33231d7160d69cb777ee0c2c553fcddf5138993e6dd9', finalized: true },
  { id: 'base-sepolia', name: 'Base Sepolia', chainId: 84532, environment: 'Testnet', kind: 'OP Stack', explorer: 'https://sepolia.basescan.org', endpoints: ['https://sepolia.base.org', 'https://base-sepolia-rpc.publicnode.com'] },
  { id: 'arc-testnet', name: 'Arc Testnet', chainId: 5042002, environment: 'Testnet', kind: 'EVM L1', explorer: 'https://explorer.testnet.arc.io', endpoints: ['https://rpc.testnet.arc.io', 'https://arc-testnet.drpc.org'] },
]

export const forks = [
  { id: 'london', name: 'London', date: '2021-08-05', ids: [1559, 3198, 3529, 3541, 3554], source: 'https://blog.ethereum.org/2021/07/15/london-mainnet-announcement' },
  { id: 'shanghai', name: 'Shanghai', date: '2023-04-12', ids: [3651, 3855, 3860, 4895, 6049], source: 'https://steel.ethereum.foundation/docs/execution-specs/specs/reference/src/ethereum/forks/shanghai/index.html' },
  { id: 'cancun', name: 'Cancun', date: '2024-03-13', ids: [1153, 4788, 4844, 5656, 6780, 7044, 7045, 7514, 7516], source: 'https://eips.ethereum.org/EIPS/eip-7569' },
  { id: 'pectra', name: 'Pectra', date: '2025-05-07', ids: [2537, 2935, 6110, 7002, 7251, 7549, 7623, 7685, 7691, 7702, 7840], source: 'https://eips.ethereum.org/EIPS/eip-7600' },
  { id: 'fusaka', name: 'Fusaka', date: '2025-12-03', ids: [7594, 7642, 7823, 7825, 7883, 7892, 7910, 7917, 7918, 7934, 7935, 7939, 7951], source: 'https://eips.ethereum.org/EIPS/eip-7607' },
  { id: 'glamsterdam', name: 'Glamsterdam', date: null, ids: [2780, 7688, 7708, 7732, 7778, 7843, 7928, 7954, 7976, 7981, 7997, 8024], source: 'https://blog.ethereum.org/2026/09/17/glamsterdam-testnet-announcement' },
] as const

export const eips = [
  { id: 3198, name: 'BASEFEE', category: 'Opcode' },
  { id: 3855, name: 'PUSH0', category: 'Opcode' },
  { id: 1153, name: 'Transient storage', category: 'Opcode' },
  { id: 4788, name: 'Beacon block root', category: 'System contract' },
  { id: 4844, name: 'Blob transactions', category: 'Opcode' },
  { id: 5656, name: 'MCOPY', category: 'Opcode' },
  { id: 2537, name: 'BLS12-381 precompiles', category: 'Precompile' },
  { id: 2935, name: 'Historical block hashes', category: 'System contract' },
  { id: 7702, name: 'EOA code delegation', category: 'Transaction' },
  { id: 7939, name: 'Count leading zeros', category: 'Opcode' },
  { id: 7951, name: 'P-256 verification', category: 'Precompile' },
  { id: 7708, name: 'Native transfer logs', category: 'Receipt logs' },
] as const

export type Eip = (typeof eips)[number]
