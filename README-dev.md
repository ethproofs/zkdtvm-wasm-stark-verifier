# dt-wasm-verifier

Pre-built WASM verifier for **zkDTVM Seal proofs**. No Rust toolchain required — just Node.js.

Built from the upstream [`zkdtvm-wasm-stark-verifier`](https://github.com/AntChainOpenLabs/zkdtvm-wasm-stark-verifier)
**`1.0.0-preview`** branch (commit `4010ec2`, *"ship v1.0.0-alpha preview zero-import WASM verifier"*),
targeting **zkDTVM v1.0.0-alpha**.

> **Precompiled preview.** Upstream removed the Rust crate (`Cargo.toml`, `src/lib.rs`)
> and ships `dt_wasm_verifier_bg.wasm` precompiled, together with hand-written JS glue.
> A source-buildable verifier will follow once the zkDTVM core repository is
> open-sourced. Until then the `.wasm` cannot be rebuilt here. Check its SHA-256
> against `fixtures/example_1/source.json`.

---

## Integration

The entry point is **`dt_wasm_verifier.js`** inside `pkg-web/` (browser ESM) or `pkg-node/` (Node.js CommonJS).

### Browser (ES module)

```js
import init, { initVerifierRuntime, verifyCompressedBytes }
  from './pkg-web/dt_wasm_verifier.js';

// 1. Load & instantiate WASM (once per page / worker)
await init();
initVerifierRuntime();

// 2. Verify
const proof = new Uint8Array(/* bare .seal bytes */);
const vk    = new Uint8Array(/* 32-byte SealKey (vk.bin) */);

try {
  verifyCompressedBytes(proof, vk);   // no exception = PASS
  console.log('PASS');
} catch (e) {
  console.log('FAIL', e);
}
```

### Node.js

```js
const { initVerifierRuntime, verifyCompressedBytes } = require('./pkg-node/dt_wasm_verifier.js');

initVerifierRuntime();

const proof = fs.readFileSync('fixtures/example_1/proof.bin');
const vk    = fs.readFileSync('fixtures/example_1/vk.bin');

verifyCompressedBytes(proof, vk);  // throws on failure
```

### API reference

| Function | Signature | Description |
|----------|-----------|-------------|
| `init()` | `(moduleOrPath?) → Promise<InitOutput>` | Load & instantiate WASM. **`pkg-web` only** (`pkg-node` loads on `require`, `pkg/` on import). `initSync(bytes)` is also available. |
| `initVerifierRuntime()` | `() → void` | Decompress and cache the embedded Seal AIR catalog. Idempotent. **Throws** if setup fails. |
| `verifyCompressedBytes(proof, vk)` | `(Uint8Array, Uint8Array) → void` | Verify a bare `.seal`. **Throws** `Error("DTV_...")` on failure. |
| `verifyCompressedOk(proof, vk)` | `(Uint8Array, Uint8Array) → boolean` | Same as above, returning `true`/`false`. |
| `verifySeal(proof, vk, publicBytes?)` | `(Uint8Array, Uint8Array, Uint8Array?) → VerifiedSeal` | Verify a bare `.seal` or `.receipt`, plus optional public output bytes. Returns `{ mode, modeName, outputHash, outputHashName, exitCode, outputDigest, elfSha256 }`. |

The `zkdtvm_wasm_stark_verifier.*` wrappers add the legacy `main()` / `verify_stark()`
names and re-export the functions above.

Limits: bare Seal ≤ **300,000 B**, receipt ≤ **4 MiB**, public output ≤ **4 MiB**.
The VK must be exactly **32 bytes**. Every rejection is a `DTV_*` error, never a
WASM trap, and the runtime stays usable afterwards.

### Byte format

- **`proof`**: bare zkDTVM **Seal** bytes, as written to a `.seal` file.
- **`vk`**: the **32-byte `SealKey`**. It binds the protocol identity, the
  guest ELF SHA-256, the output hash algorithm, and all four terminal Seal modes.
  EthProofs `verifier_id` = `0x` + hex(SealKey).

> **Changed in 1.0.0-preview (npm 0.5.0).** The 2,440-byte SDK application key and
> SealProof v6 from the v0.8.0 backend are rejected. The Seal AIR catalog is
> embedded in the `.wasm`.

---

## Smoke test

Run all fixtures in one command:

```bash
npm run verify:node
```

Output:

```
Running 1 fixture(s):

[example_1]
  proof fixtures/example_1/proof.bin (241897 bytes)
  vk    fixtures/example_1/vk.bin (32 bytes)
  OK ~90 ms

Done: 1 passed, 0 failed
```

Or verify a specific proof/vk pair:

```bash
node verify-node.mjs /path/to/proof.seal /path/to/vk.bin
```

---

## Browser demo

```bash
npm run demo
```

Open **http://127.0.0.1:8788/**. Two modes:

- **Fixtures tab**: select any fixture from `fixtures/index.json`, click Verify.
- **Upload tab**: drag & drop your own `.seal` proof and 32-byte `vk.bin`.

---

## Fixtures

`fixtures/example_1/` is the upstream sample for Ethereum block 25248915
(`web/samples/block_25248915.seal` and `zkdtvm_vks/v1.0.0-alpha/vk.bin` upstream).
`fixtures/example_1/source.json` is upstream's `web/samples/source.json`. It records
`program_identity`, `verifier_id` and SHA-256 checksums for the `.wasm`, the VK and
the proof. Check them after any refresh:

```bash
shasum -a 256 fixtures/example_1/proof.bin fixtures/example_1/vk.bin pkg*/dt_wasm_verifier_bg.wasm
```

### Adding fixtures

1. Create a folder under `fixtures/<name>/` with `proof.bin` and `vk.bin`.
2. Add an entry to `fixtures/index.json`:

```json
{
  "name": "<name>",
  "description": "...",
  "proof": "/fixtures/<name>/proof.bin",
  "vk": "/fixtures/<name>/vk.bin"
}
```

Both the demo page and `npm run verify:node` will automatically pick up the new fixture.

---

## Project structure

```
├── pkg/                  # Bundler package (npm entry point)
├── pkg-web/              # Browser ES module package
├── pkg-node/             # Node.js CommonJS package
├── fixtures/             # Sample proof & VK files
│   ├── index.json        # Fixture manifest (auto-discovered)
│   └── example_1/        # Sample Seal proof (valid) + source.json provenance
├── demo/                 # Browser demo UI
├── serve.mjs             # Local HTTP server for the demo
├── verify-node.mjs       # Node.js smoke test (runs all fixtures)
└── package.json
```

---

## Updating from upstream

This branch carries only the packaged artifacts. `main` mirrors upstream. To refresh:

1. Copy `dt_wasm_verifier.js`, `dt_wasm_verifier.d.ts`, `dt_wasm_verifier_bg.wasm`
   and `dt_wasm_verifier_bg.wasm.d.ts` from upstream `pkg-web/` and `pkg-node/`.
2. Copy `dt_wasm_verifier_bg.wasm` and `dt_wasm_verifier_bg.wasm.d.ts` into `pkg/`. The
   binary is identical across targets.
3. Regenerate `pkg/dt_wasm_verifier_bg.js` from upstream `pkg-web/dt_wasm_verifier.js`:
   keep everything above `function finalizeInit`, drop the `wasmModule` / `wasmInstance`
   bindings and the loader, and append:

   ```js
   export function __wbg_set_wasm(val) {
       wasm = val;
       runtimeReady = false;
   }
   ```

   `pkg/zkdtvm_wasm_stark_verifier.js` imports the `.wasm` as an ES module and passes
   its exports to `__wbg_set_wasm`. Because the module is zero-import, no import
   object is needed.
4. Refresh `fixtures/`, bump `version` in all four `package.json` files, then run
   `npm test` and `npm run verify:node`.
