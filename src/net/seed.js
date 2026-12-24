// A fair dice seed for an online battle, agreed by commit and reveal, so that neither player can pick the dice.
// Each side makes a secret of 128 random bits and first sends only its commitment, the SHA-256 of the secret. Only
// once it has the other side's commitment does it send its secret (the reveal). Each checks that the other's secret
// matches the commitment it sent earlier, and both work the seed out from the two secrets together: the first 6
// bytes of SHA-256(host secret, then guest secret), a whole number below 2^48 (a safe integer, as rules/game.js
// createGame takes). Neither could choose its secret after seeing the other's, so neither could steer the seed.
//
// Pure (crypto.getRandomValues and crypto.subtle, in node too): the message exchange is in net/channel.js
// (agreeSeed); the tests are net/net.test.js.

import { sha256 } from './words.js'

const HEX = /^[0-9a-f]*$/
export const toHex = bytes => [...bytes].map(x => x.toString(16).padStart(2, '0')).join('')
export function fromHex (hex) {
  if (typeof hex !== 'string' || hex.length % 2 || !HEX.test(hex)) throw new Error('not hex')
  const b = new Uint8Array(hex.length / 2)
  for (let i = 0; i < b.length; i++) b[i] = parseInt(hex.slice(2 * i, 2 * i + 2), 16)
  return b
}
export const isSecret = v => typeof v === 'string' && /^[0-9a-f]{32}$/.test(v)
export const isCommit = v => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v)

// a new secret: 128 random bits, as 32 hex digits
export const makeSecret = () => toHex(crypto.getRandomValues(new Uint8Array(16)))
// its commitment: SHA-256 of the secret's 16 bytes, as 64 hex digits
export async function commitFor (secret) {
  if (!isSecret(secret)) throw new Error('a secret is 32 hex digits')
  return toHex(await sha256(fromHex(secret)))
}
// whether `secret` is the one `commit` was made from
export async function checkReveal (secret, commit) {
  return isSecret(secret) && isCommit(commit) && (await commitFor(secret)) === commit
}
// the seed from both secrets (the host's first)
export async function seedFrom (hostSecret, guestSecret) {
  if (!isSecret(hostSecret) || !isSecret(guestSecret)) throw new Error('a secret is 32 hex digits')
  const h = await sha256(new Uint8Array([...fromHex(hostSecret), ...fromHex(guestSecret)]))
  let n = 0
  for (let i = 0; i < 6; i++) n = n * 256 + h[i]
  return n
}
