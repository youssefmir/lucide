// Signal helpers for the breathing rate: remove a linear trend, a radix-2 FFT and the strongest
// frequency in a band with its signal-to-noise ratio (Hann window, zero padding, interpolated peak).
// Copied from Pulsar (github.com/4woken/Health-Monitoring-Software), src/camera/pulse/rppg.ts.

/** Removes the mean and the least-squares linear trend. */
export function detrend(x: Float64Array): Float64Array {
  const n = x.length
  const out = new Float64Array(n)
  if (n < 2) return out
  const mt = (n - 1) / 2
  let mx = 0
  for (let i = 0; i < n; i++) mx += x[i]
  mx /= n
  let num = 0
  let den = 0
  for (let i = 0; i < n; i++) {
    num += (i - mt) * (x[i] - mx)
    den += (i - mt) ** 2
  }
  const slope = den > 0 ? num / den : 0
  for (let i = 0; i < n; i++) out[i] = x[i] - mx - slope * (i - mt)
  return out
}

/** In-place iterative radix-2 FFT. The length must be a power of two. */
export function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      ;[re[i], re[j]] = [re[j], re[i]]
      ;[im[i], im[j]] = [im[j], im[i]]
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len
    const wr = Math.cos(ang)
    const wi = Math.sin(ang)
    for (let i = 0; i < n; i += len) {
      let cr = 1
      let ci = 0
      for (let k = 0; k < len / 2; k++) {
        const a = i + k
        const b = a + len / 2
        const tr = re[b] * cr - im[b] * ci
        const ti = re[b] * ci + im[b] * cr
        re[b] = re[a] - tr
        im[b] = im[a] - ti
        re[a] += tr
        im[a] += ti
        const next = cr * wr - ci * wi
        ci = cr * wi + ci * wr
        cr = next
      }
    }
  }
}

export interface Peak {
  /** Frequency of the strongest component in the band, Hz. */
  hz: number
  /** Power at the peak and its first harmonic against the rest of the band, dB. */
  snrDb: number
}

/** The strongest frequency between lowHz and highHz, with its spectral SNR. Null without enough signal. */
export function spectralPeak(
  x: Float64Array,
  rateHz: number,
  lowHz: number,
  highHz: number,
): Peak | null {
  const n = x.length
  if (n < 2 * rateHz) return null
  let nfft = 1
  while (nfft < Math.max(2048, 4 * n)) nfft <<= 1
  const re = new Float64Array(nfft)
  const im = new Float64Array(nfft)
  let energy = 0
  for (let i = 0; i < n; i++) {
    const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1))
    re[i] = x[i] * w
    energy += re[i] ** 2
  }
  if (!(energy > 1e-20) || !Number.isFinite(energy)) return null
  fft(re, im)
  const power = new Float64Array(nfft / 2 + 1)
  for (let k = 0; k < power.length; k++) power[k] = re[k] ** 2 + im[k] ** 2
  const hzPerBin = rateHz / nfft
  const kLo = Math.max(1, Math.ceil(lowHz / hzPerBin))
  const kHi = Math.min(power.length - 2, Math.floor(highHz / hzPerBin))
  if (kHi <= kLo) return null
  let best = kLo
  for (let k = kLo; k <= kHi; k++) if (power[k] > power[best]) best = k
  // Gaussian (log-parabolic) interpolation of the peak position.
  const la = Math.log(power[best - 1] + 1e-30)
  const lb = Math.log(power[best] + 1e-30)
  const lc = Math.log(power[best + 1] + 1e-30)
  const den = la - 2 * lb + lc
  const shift = den < 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (la - lc)) / den)) : 0
  const hz = (best + shift) * hzPerBin
  // Signal: the main lobe around the pulse and around its first harmonic.
  const half = (1.2 * rateHz) / n
  let signal = 0
  let noise = 0
  for (let k = kLo; k <= kHi; k++) {
    const f = k * hzPerBin
    if (Math.abs(f - hz) <= half || Math.abs(f - 2 * hz) <= 2 * half) signal += power[k]
    else noise += power[k]
  }
  const snrDb = 10 * Math.log10((signal + 1e-30) / (noise + 1e-30))
  return { hz, snrDb }
}
