/* tslint:disable */
/* eslint-disable */
export type { VerifiedSeal, InitInput, InitOutput, SyncInitInput } from './dt_wasm_verifier.js';
export { initVerifierRuntime, verifyCompressedBytes, verifyCompressedOk, verifySeal, initSync } from './dt_wasm_verifier.js';
export { default } from './dt_wasm_verifier.js';

export function main(): void;
export function verify_stark(proof_bytes: Uint8Array, vk_bytes: Uint8Array): boolean;
