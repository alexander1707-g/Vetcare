/* VetCare - Gráficos de porcentaje (dona) para las tablas */
const COLORES_DE_GRAFICO = ['#2563eb', '#16a34a', '#f59e0b', '#8b5cf6', '#06b6d4', '#94a3b8'];

// Cuenta cuántas filas hay de cada valor; deja los 5 mayores y agrupa el resto en "Otros".
function contarPor(filas, obtenerValor) {
  const conteo = new Map();
  filas.forEach((fila) => {
    const valor = obtenerValor(fila) || 'Sin dato';
    conteo.set(valor, (conteo.get(valor) || 0) + 1);
  });
  const ordenados = [...conteo].sort((a, b) => b[1] - a[1]);
  if (ordenados.length <= 6) return ordenados;
  return [...ordenados.slice(0, 5), ['Otros', ordenados.slice(5).reduce((suma, [, n]) => suma + n, 0)]];
}

function dibujarGraficos(identificador, graficos) {
  const contenedor = obtenerElementoPorId(identificador);
  const tarjetas = graficos.map(({ titulo, datos, colores = COLORES_DE_GRAFICO }) => {
    const total = datos.reduce((suma, [, n]) => suma + n, 0);
    if (!total) return '';
    let acumulado = 0;
    const tramos = datos.map(([, n], i) => {
      const inicio = (acumulado / total) * 100;
      acumulado += n;
      return `${colores[i]} ${inicio}% ${(acumulado / total) * 100}%`;
    });
    const leyenda = datos.map(([nombre, n], i) =>
      `<li><i style="background:${colores[i]}"></i><span>${escaparHtml(nombre)}</span><strong>${Math.round((n / total) * 100)}%</strong><small>(${n})</small></li>`).join('');
    return `<figure class="tarjeta grafico"><figcaption>${titulo}</figcaption>
      <div class="grafico-cuerpo"><div class="grafico-dona" style="background:conic-gradient(${tramos.join(',')})" aria-hidden="true"><span>${total}</span></div><ul>${leyenda}</ul></div></figure>`;
  }).join('');
  contenedor.innerHTML = tarjetas;
  contenedor.hidden = !tarjetas;
}
