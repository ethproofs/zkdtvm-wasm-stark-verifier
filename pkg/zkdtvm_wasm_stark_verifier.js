import * as wasm from "./dt_wasm_verifier_bg.wasm";
import { __wbg_set_wasm, initVerifierRuntime, verifyCompressedOk } from "./dt_wasm_verifier_bg.js";

__wbg_set_wasm(wasm);

export { initVerifierRuntime, verifyCompressedBytes, verifyCompressedOk, verifySeal } from "./dt_wasm_verifier_bg.js";

// The bundler instantiates the WASM on import; kept so `await init()` stays valid.
export default async function init() {}

export function main() {
    initVerifierRuntime();
}

export function verify_stark(proof_bytes, vk_bytes) {
    return verifyCompressedOk(proof_bytes, vk_bytes);
}
