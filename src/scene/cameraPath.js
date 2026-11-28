import * as THREE from 'three'

/*
 * Time-parameterised camera path.
 *
 * Each key is a "shot": { t (seconds on the master timeline), pos, look }.
 * Position and look target are interpolated with cubic Hermite splines whose tangents are
 * finite differences over the REAL time gaps (non-uniform Catmull–Rom):
 *   • velocity is continuous through every shot, so the camera flows past items instead of
 *     stopping at each one (per-segment easing would look robotic);
 *   • timing follows the shot list exactly (a uniform spline would race through short gaps
 *     and crawl through long ones);
 *   • first/last tangents are zero, so it eases out of rest and settles into the hero frame;
 *   • tension < 1 shortens tangents, which tames overshoot between tightly spaced shots.
 */
export function createCameraPath(keys, { tension = 0.85 } = {}) {
  const n = keys.length
  const T = keys.map((k) => k.t)
  const P = keys.map((k) => new THREE.Vector3(...k.pos))
  const L = keys.map((k) => new THREE.Vector3(...k.look))

  const tangents = (A) =>
    A.map((_, i) => {
      if (i === 0 || i === n - 1) return new THREE.Vector3() // start from / settle to rest
      return A[i + 1]
        .clone()
        .sub(A[i - 1])
        .multiplyScalar(tension / (T[i + 1] - T[i - 1]))
    })
  const MP = tangents(P)
  const ML = tangents(L)

  const a = new THREE.Vector3()
  const b = new THREE.Vector3()
  function hermite(A, M, i, s, h, out) {
    const s2 = s * s
    const s3 = s2 * s
    const h00 = 2 * s3 - 3 * s2 + 1
    const h10 = s3 - 2 * s2 + s
    const h01 = -2 * s3 + 3 * s2
    const h11 = s3 - s2
    out.copy(A[i]).multiplyScalar(h00)
    out.add(a.copy(M[i]).multiplyScalar(h10 * h))
    out.add(b.copy(A[i + 1]).multiplyScalar(h01))
    out.add(a.copy(M[i + 1]).multiplyScalar(h11 * h))
    return out
  }

  /** Writes the camera position and look target at timeline time t (clamped to the path). */
  function at(t, outPos, outLook) {
    if (t <= T[0]) return outPos.copy(P[0]), outLook.copy(L[0])
    if (t >= T[n - 1]) return outPos.copy(P[n - 1]), outLook.copy(L[n - 1])
    let i = 0
    while (t > T[i + 1]) i++
    const h = T[i + 1] - T[i]
    const s = (t - T[i]) / h
    hermite(P, MP, i, s, h, outPos)
    hermite(L, ML, i, s, h, outLook)
  }

  return { at, start: keys[0], end: keys[n - 1], duration: T[n - 1] }
}
