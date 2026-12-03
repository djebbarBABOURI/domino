import { randomBytes } from "node:crypto";

const N = 624;
const M = 397;

export class Alea {
  constructor(graine) {
    this.mt = new Uint32Array(N);
    this.i = N + 1;
    this._graine(graine === undefined ? randomBytes(16).readUInt32LE(0) : graine);
  }

  _initGenrand(s) {
    const mt = this.mt;
    mt[0] = s >>> 0;
    for (let k = 1; k < N; k++) {
      const prev = mt[k - 1] ^ (mt[k - 1] >>> 30);
      mt[k] = (Math.imul(1812433253, prev) + k) >>> 0;
    }
    this.i = N;
  }

  /**  init_by_array sur les mots de 32 bits de |graine|. */
  _graine(graine) {
    let n = BigInt(Math.abs(graine));
    const cle = [];
    do {
      cle.push(Number(n & 0xffffffffn));
      n >>= 32n;
    } while (n > 0n);
    const mt = this.mt;
    this._initGenrand(19650218);
    let i = 1;
    let j = 0;
    for (let k = Math.max(N, cle.length); k > 0; k--) {
      const prev = mt[i - 1] ^ (mt[i - 1] >>> 30);
      mt[i] = ((mt[i] ^ Math.imul(prev, 1664525)) + cle[j] + j) >>> 0;
      i++;
      j++;
      if (i >= N) {
        mt[0] = mt[N - 1];
        i = 1;
      }
      if (j >= cle.length) j = 0;
    }
    for (let k = N - 1; k > 0; k--) {
      const prev = mt[i - 1] ^ (mt[i - 1] >>> 30);
      mt[i] = ((mt[i] ^ Math.imul(prev, 1566083941)) - i) >>> 0;
      i++;
      if (i >= N) {
        mt[0] = mt[N - 1];
        i = 1;
      }
    }
    mt[0] = 0x80000000;
    this.i = N;
  }

  /** Entier non signé de 32 bits. */
  _uint32() {
    const mt = this.mt;
    if (this.i >= N) {
      let k = 0;
      let y;
      for (; k < N - M; k++) {
        y = (mt[k] & 0x80000000) | (mt[k + 1] & 0x7fffffff);
        mt[k] = mt[k + M] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0);
      }
      for (; k < N - 1; k++) {
        y = (mt[k] & 0x80000000) | (mt[k + 1] & 0x7fffffff);
        mt[k] = mt[k + (M - N)] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0);
      }
      y = (mt[N - 1] & 0x80000000) | (mt[0] & 0x7fffffff);
      mt[N - 1] = mt[M - 1] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0);
      this.i = 0;
    }
    let y = mt[this.i++];
    y ^= y >>> 11;
    y ^= (y << 7) & 0x9d2c5680;
    y ^= (y << 15) & 0xefc60000;
    y ^= y >>> 18;
    return y >>> 0;
  }

  /** Flottant dans [0, 1) avec 53 bits de précision. */
  random() {
    const a = this._uint32() >>> 5;
    const b = this._uint32() >>> 6;
    return (a * 67108864 + b) / 9007199254740992;
  }


    /** Entier dans [0, n) */
  randrange(n) {
    if (n <= 0) throw new RangeError("randrange attend n > 0");
    const k = 32 - Math.clz32(n);
    let r;
    do {
      r = this._uint32() >>> (32 - k);
    } while (r >= n);
    return r;
  }

  choice(seq) {
    if (!seq.length) throw new RangeError("choice sur une séquence vide");
    return seq[this.randrange(seq.length)];
  }

  /** Mélange en place */
  shuffle(x) {
    for (let i = x.length - 1; i > 0; i--) {
      const j = this.randrange(i + 1);
      [x[i], x[j]] = [x[j], x[i]];
    }
    return x;
  }
}

