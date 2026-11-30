# EVM Observatory

A static, open-source dashboard for Ethereum execution-layer feature adoption. It ships a fork coverage matrix, individual EIP assessments, reproducible RPC evidence and a Git-backed change history. Public RPCs are queried by the scanner and the site reads the resulting JSON.

## Run locally

Use Node.js 24 and npm. The lockfile installs Foundry Anvil for the integration tests.

```sh
npm ci
npm test
npm run dev
npm run scan
npm run build
npm run preview
```

The site displays the last committed scan on startup. The scanner writes the latest data to `public/data/latest.json`. Meaningful status or early-adoption changes create immutable evidence snapshots in `public/data/snapshots/`. Git retains prior daily snapshots. No API keys, transaction signatures, database or persistent server are required.

## Coverage

The catalog covers Ethereum, Base, Arbitrum One, OP Mainnet, Polygon PoS, Avalanche C-Chain, Arc mainnet and Injective mainnet, plus the Sepolia, Base Sepolia and Arc testnets. The tracked EIPs are 3198 (BASEFEE), 3855 (PUSH0), 1153 (transient storage), 4788 (beacon block root), 4844 (BLOBHASH), 5656 (MCOPY), 2537 (BLS12-381), 2935 (historical block hashes), 7702 (EOA code delegation), 7939 (CLZ), 7951 (P-256) and 7708 (native transfer logs).

The fork matrix shows fresh verified probes divided by tracked EIPs. The fork headers show the size of the reference lists. Glamsterdam uses a preview list from the Ethereum Foundation announcement. Consensus, networking and other unprobed EIPs remain visible in fork coverage details as untracked.

## Interpret and reproduce the evidence

- **Verified** means every tracked vector for the EIP passed. Gas accounting, rollback and other edge cases may be outside the current vector set.
- **Partial** indicates a verified subset. EIP-2537 checks G1 addition at infinity. EIP-4844 checks only BLOBHASH without blob transactions. EIP-7951 checks a valid signature, malformed input and two gas stipends. Full BLS operations and P-256 arithmetic edge cases need additional vectors.
- **Modified** requires observed behavior and either a distinguishing vector or corroborating official documentation. Arc EIP-7708 evidence combines a canonical receipt with documentation of native USDC semantics and activation. Early adoption refers to Arc mainnet relative to Ethereum mainnet.
- **Unsupported** requires negative results across at least two endpoint hosts. **Unknown** covers insufficient samples, conflicts and provider limitations. An unsuccessful rerun retains a previously conclusive observation and displays the latest failure. A result becomes stale 72 hours after its last conclusive observation.

The scanner checks chain IDs, requires the catalogued Ethereum and Sepolia genesis hashes, records other genesis hashes where available and rechecks the pinned block hash. Other chains use a 32-block depth relative to the RPC tip. Ethereum and Sepolia use the finalized tag with a depth fallback. Endpoint hosts can share provider infrastructure. A bounded 64-block log search cannot prove the absence of EIP-7708.

For `eth_call` evidence, send `{data: input, to, gas: "0x989680"}` as the first argument and the evidence block number encoded in hex as the second. Omit `to` for initcode simulation. For BASEFEE, include the recorded `gasPrice`, set `from` to `0x000000000000000000000000000000000000dead` and provide `{"0x000000000000000000000000000000000000dead":{"balance":"0x1000000000000000000000000"}}` as the third argument. This temporary override avoids client free-simulation semantics. If the RPC rejects overrides the result is inconclusive. EIP-4788 and EIP-2935 calls must return the pinned header's `parentBeaconBlockRoot` and `parentHash`; empty data means the system contract is absent. The EIP-7702 call adds the `authorizationList` from `scripts/probes.ts` (a fixed test key delegating to `0x00000000000000000000000000000000000beef0` with chain ID 0 and nonce 0) and a third-argument override that sets that target's code and the authority's nonce to zero. For a native transfer, retrieve the receipt by its transaction hash and verify the recorded emitter, event topics and amount.

## GitHub Pages

Set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. The repository must allow the workflow's scoped token to commit dataset changes to `main`. The **Refresh and publish** workflow runs on source pushes to `main`, on demand and daily at 02:23 UTC. It tests, scans, validates and builds the site before pushing the dataset and deploying the same static artifact. A non-fast-forward dataset push fails the run and prevents deploying outdated data. The PR workflow performs local Anvil checks and the static build without calling public RPCs.

## Contribute

If a status looks wrong, open a [correction issue](https://github.com/code0xff/evm/issues/new?template=correction.yml) with an official source or an `eth_call` result. Each evidence panel on the site links to the form with the network, EIP and shown status filled in.

Add public, credential-free RPCs in `src/catalog.ts`. Document fork membership, chain IDs and sources when editing the catalog. Add deterministic vectors in `scripts/probes.ts` and verify the positive and negative cases against Foundry. Include official sources for reviewed differences and activation claims.

## License

[Apache 2.0](LICENSE). The bundled Pretendard and JetBrains Mono fonts are distributed under the SIL Open Font License; see `src/assets/fonts/OFL-*.txt`.
