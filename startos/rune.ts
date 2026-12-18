// Narrowing a Core Lightning rune without asking the node.
//
// A rune is base64url(32-byte code + "restriction&restriction..."). The code
// is the SHA-256 state after a 64-byte secret block and, for each restriction,
// its text padded like the end of a SHA-256 message. Whoever holds a rune can
// therefore append a restriction, and nobody can take one away again
// (https://docs.corelightning.org/reference/createrune). node:crypto cannot
// resume from a given state, so the compression function is written out here.

const K: number[] = []
for (let n = 2; K.length < 64; n++) {
  let prime = true
  for (let d = 2; d * d <= n; d++) if (n % d === 0) prime = false
  if (prime) K.push(fraction(n))
}

/** The first 32 bits of the fractional part of a small prime's cube root, exactly. */
function fraction(n: number): number {
  // floor(cbrt(n) * 2^32) by binary search on integers.
  const target = BigInt(n) << 96n
  let low = 0n
  let high = 1n << 36n
  while (high - low > 1n) {
    const mid = (low + high) >> 1n
    if (mid * mid * mid <= target) low = mid
    else high = mid
  }
  return Number(low & 0xffffffffn)
}

const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n))

/** One SHA-256 compression: the state after `block` (64 bytes). */
function compress(state: number[], block: Buffer): number[] {
  const w: number[] = []
  for (let i = 0; i < 16; i++) w.push(block.readUInt32BE(i * 4))
  for (let i = 16; i < 64; i++) {
    const a = w[i - 15]
    const b = w[i - 2]
    const s0 = rotr(a, 7) ^ rotr(a, 18) ^ (a >>> 3)
    const s1 = rotr(b, 17) ^ rotr(b, 19) ^ (b >>> 10)
    w.push((w[i - 16] + s0 + w[i - 7] + s1) >>> 0)
  }
  let [a, b, c, d, e, f, g, h] = state
  for (let i = 0; i < 64; i++) {
    const s1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)
    const t1 = (h + s1 + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0
    const s0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)
    const t2 = (s0 + ((a & b) ^ (a & c) ^ (b & c))) >>> 0
    ;[h, g, f, e, d, c, b, a] = [
      g,
      f,
      e,
      (d + t1) >>> 0,
      c,
      b,
      a,
      (t1 + t2) >>> 0,
    ]
  }
  return [a, b, c, d, e, f, g, h].map((x, i) => (x + state[i]) >>> 0)
}

/** SHA-256's end-of-message padding for a message of `length` bytes. */
function padding(length: number): Buffer {
  const zeros = (119 - (length % 64)) % 64
  const end = Buffer.alloc(1 + zeros + 8)
  end[0] = 0x80
  end.writeBigUInt64BE(BigInt(length) * 8n, 1 + zeros)
  return end
}

/** `rune` with one more restriction: any one of `alternatives` must hold. */
export function restrictRune(rune: string, alternatives: string[]): string {
  if (
    !alternatives.length ||
    alternatives.some((a) => !/^[\w/]+[=/^$~<>{}#][\w.-]*$/.test(a))
  )
    throw new Error('restriction not supported')
  const raw = Buffer.from(rune.trim(), 'base64url')
  if (raw.length < 33) throw new Error('not a rune')
  const text = raw.subarray(32)
  // The length hashed so far: the secret's block, then each restriction with
  // its padding. A "\" escapes the character after it.
  let length = 64
  let size = 0
  const end = () => {
    length += size
    length += padding(length).length
    size = 0
  }
  for (let i = 0; i < text.length; i++) {
    if (text[i] === 0x26) end()
    else if (text[i] === 0x5c) {
      size += 2
      i++
    } else size++
  }
  end()
  const added = Buffer.from(alternatives.join('|'))
  const message = Buffer.concat([added, padding(length + added.length)])
  let state = Array.from({ length: 8 }, (_, i) => raw.readUInt32BE(i * 4))
  for (let i = 0; i < message.length; i += 64)
    state = compress(state, message.subarray(i, i + 64))
  const code = Buffer.alloc(32)
  state.forEach((x, i) => code.writeUInt32BE(x, i * 4))
  return Buffer.concat([code, text, Buffer.from('&'), added])
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
}

/** What lnaddr needs from Core Lightning: make invoices and look them up. */
export const invoiceOnly = ['method=invoice', 'method=listinvoices']
