// Mi cuenta aparte: tabla 250x18, E 1600, 3,25 veces más con los años; peso solo entre dos postes (apoyo simple, sin ayuda).
const E = 1600, I = 250 * 18 ** 3 / 12, G = 9.81, K = 3.25, propio = 250 * 18 * 680 / 1e9;      // kg por mm
const hunde = (kg, L) => 5 * (kg / L + propio) * G * L ** 4 / (384 * E * I) * K;
for (const [n, W, c] of [["1200 hoy", 1200, [100, 600, 1100]], ["900 hoy", 900, [170, 730]], ["900 con 3 postes", 900, [100, 450, 800]], ["900 corridos", 900, [225, 675]], ["600 hoy", 600, [120, 480]]]) {
  const L = Math.max(...c.slice(1).map((x, i) => x - c[i])), tope = L / 150;
  let max = 0; while (hunde(max + 0.1, L) <= tope) max += 0.1;
  console.log(n, "| vano", L, "| misma carga por metro", hunde(25 / W * L, L).toFixed(2), "| los 25 kg juntos", hunde(25, L).toFixed(2), "| tope", tope.toFixed(2), "| kg que aguanta el tramo", max.toFixed(1));
}
