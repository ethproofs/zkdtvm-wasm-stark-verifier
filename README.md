# zkDTVM Wasm Stark Verifier

WebAssembly bindings for the zkDTVM STARK verifier.

## Overview

This module provides WebAssembly bindings for the zkDTVM STARK verifier, enabling proof verification to run directly in both web browsers and Node.js environments.

| Component        | Version |
| ---------------- | ------- |
| zkdtvm           | v1.0.0-alpha |
| Verifier backend | [`zkdtvm-wasm-stark-verifier`](https://github.com/AntChainOpenLabs/zkdtvm-wasm-stark-verifier/tree/1.0.0-preview) `1.0.0-preview` (precompiled) |

> **Breaking change in 0.5.0.** The verifier now targets **zkDTVM v1.0.0-alpha**
> Seal proofs, and the verification key is a **32-byte `SealKey`** instead of the
> 2,440-byte SDK application key. Proofs and keys from 0.4.0 are rejected and
> must be re-exported. See [Byte format](#byte-format).
>
> The `.wasm` is now a **zero-import** module of ~183 KB (was ~2.1 MB). It has no
> `wasm-bindgen` runtime and no JS imports.
>
> **Preview binary.** Upstream ships this `.wasm` precompiled while the zkDTVM
> core repository is being open-sourced. A source-buildable verifier will follow.

> **Breaking change in 0.4.0.** The verifier consumed SealProof v6 bytes and a
> 2,440-byte SDK application key. Superseded by the 0.5.0 format above.

> **Breaking change in 0.3.0.** The verifier accepted only the compact
> **elided** proof form. Superseded by the 0.4.0 Seal format.

> **Breaking change in 0.2.0.** The verification key input became the full
> serialized key rather than the 32-byte digest used by 0.1.x.

## Usage

### Installation

```bash
npm install @ethproofs/zkdtvm-wasm-stark-verifier
```

### React Integration

```typescript
import init, { main, verify_stark } from '@ethproofs/zkdtvm-wasm-stark-verifier';

await init(); // No-op with bundlers (the WASM loads on import); kept for compatibility
main(); // Warm the embedded Seal AIR catalog once; throws if setup fails

// Verify a proof (returns true/false, never throws)
const isValid = verify_stark(proofBytes, vkBytes);
```

`verify_stark` is unchanged. The package also exports the underlying functions:

| Function | Behavior |
| --- | --- |
| `initVerifierRuntime()` | Same as `main()`. Idempotent. |
| `verifyCompressedBytes(proof, vk)` | Returns on success; throws `Error("DTV_...")` on failure. |
| `verifyCompressedOk(proof, vk)` | Same as `verify_stark`. |
| `verifySeal(proof, vk, publicBytes?)` | Verifies a bare `.seal` or a `.receipt`, plus optional public output bytes. Returns `{ mode, modeName, outputHash, outputHashName, exitCode, outputDigest, elfSha256 }`. |

### Node.js Usage

The published npm package ships the bundler build (`pkg/`). For plain Node.js,
use `pkg-node/` from this repository. It loads the WASM synchronously on `require`:

```javascript
const { main, verify_stark } = require('./pkg-node/zkdtvm_wasm_stark_verifier.js');

main();
const result = verify_stark(proofBytes, vkBytes);
```

For a browser without a bundler, use `pkg-web/` (call `await init()` first).

### Byte format

- **`proof`**: bare zkDTVM **Seal** bytes, as written to a `.seal` file (at most
  300,000 bytes). EthProofs records carry these bytes Base64-encoded in the
  `proof` field. Decode them to a `Uint8Array` before calling. Do not pass a
  receipt envelope or a proof hash (only `verifySeal` accepts receipts).
- **`vk`**: the trusted **32-byte `SealKey`** (`vk.bin`). It binds the protocol
  identity, the guest ELF SHA-256, the output hash algorithm, and all four
  terminal Seal modes (`Direct`, `Single`, `Pair`, `Multi`). EthProofs
  identifies it by `verifier_id`, which is `0x` followed by the key's 64
  lowercase hex characters. The v1.0.0-alpha key is
  `0x2bf39fd759f2c7a05af260805418e11072fa7cb07685f8640cf273482cdfcaa4`.

Every failure is reported as a `DTV_*` error, never a WASM trap: malformed
bytes, a wrong-size key, a mismatched key, or an invalid proof. The runtime stays
usable after a failure.

## Performance

Upstream reports a ~20 ms cold start (load + catalog warmup), ~30 ms per
verification and ~8 MiB of WASM linear memory. The `.wasm` is ~183 KB.

## Testing

### Node.js Example

```bash
npm run test:node
```

This loads the proof and verification key from `fixtures/` and verifies them in Node.js.

### Browser Example

```bash
npm run demo
```

This starts a local HTTP server with a browser example that demonstrates:

- Loading the WASM module in a browser environment
- File upload interface for proof and verification key files
- Interactive STARK proof verification
- Performance metrics and detailed logging
- Error handling and user feedback

**Note:** The browser example requires files to be served over HTTP due to WASM CORS restrictions. The included server script handles this automatically.
