import { apiService } from "../../services/apiservices.js";
import { socket } from "../../services/socketService.js";

// --- Estado local del pedido que se está rastreando ---
let ordenActual = null;
let intervaloBarra = null;
let intervaloRespaldo = null;

document.addEventListener("DOMContentLoaded", () => {
  cargarPedido();

  // Respaldo por si el socket se desconecta: refresca cada 20s.
  // El mecanismo principal de actualización es el socket (instantáneo);
  // esto solo cubre reconexiones perdidas.
  intervaloRespaldo = setInterval(cargarPedido, 20000);
  window.addEventListener("unload", () => {
    clearInterval(intervaloRespaldo);
    clearInterval(intervaloBarra);
  });

  // --- Actualizaciones en tiempo real vía WebSockets ---
  socket.on("order_status_update", (payload) => {
    if (!ordenActual || payload.orderId !== ordenActual.id) return;
    ordenActual = { ...ordenActual, ...payload };
    renderPedido(ordenActual);
  });

  // Evento ya existente en loader.js (toast global); aquí también
  // lo aprovechamos para refrescar la vista al instante.
  socket.on("orden_lista", (payload) => {
    if (!ordenActual || payload.orderId !== ordenActual.id) return;
    ordenActual.status = "LISTO";
    renderPedido(ordenActual);
  });
});

function getOrderIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get("orderId");
}

async function cargarPedido() {
  try {
    const pedidos = await apiService.orders.getMyOrders();
    if (!pedidos || pedidos.length === 0) {
      mostrarVacio();
      return;
    }

    const idBuscado = getOrderIdFromUrl();
    const pedido = idBuscado
      ? pedidos.find((p) => p.id === idBuscado) || pedidos[0]
      : pedidos.sort((a, b) => new Date(b.fecha) - new Date(a.fecha))[0];

    // Si ya fue entregada hace rato, no tiene sentido seguir rastreándola
    // como "activa"; igual la mostramos pero sin barra de progreso corriendo.
    ordenActual = pedido;
    renderPedido(pedido);
  } catch (error) {
    console.error("Error al rastrear el pedido:", error);
  }
}

function mostrarVacio() {
  document.getElementById("tracking-loading").style.display = "none";
  document.getElementById("tracking-content").style.display = "none";
  document.getElementById("tracking-empty").style.display = "block";
}

function renderPedido(pedido) {
  document.getElementById("tracking-loading").style.display = "none";
  document.getElementById("tracking-empty").style.display = "none";
  document.getElementById("tracking-content").style.display = "block";

  const idCorto = pedido.id.slice(-5).toUpperCase();
  document.getElementById("order-title").textContent = `Orden #${idCorto}`;

  const estado = (pedido.status || "").toUpperCase();

  actualizarPasos(estado);
  actualizarBarraProgreso(pedido, estado);
}

function actualizarPasos(estado) {
  // Nota: el paso "Entregada" se quitó del HTML (tracking.html), así que
  // ya no existe pasos.entregado. Una orden ENTREGADO simplemente muestra
  // los 3 pasos restantes como completados (nada queda "activo").
  const pasos = {
    pagado: document.getElementById("step-pagado"),
    cocina: document.getElementById("step-cocina"),
    listo: document.getElementById("step-listo"),
  };

  Object.values(pasos).forEach((el) =>
    el.classList.remove("active", "done"),
  );

  if (estado === "PAGADO") {
    pasos.pagado.classList.add("done");
    pasos.cocina.classList.add("active");
  } else if (estado === "LISTO") {
    pasos.pagado.classList.add("done");
    pasos.cocina.classList.add("done");
    pasos.listo.classList.add("active");
  } else if (estado === "ENTREGADO") {
    pasos.pagado.classList.add("done");
    pasos.cocina.classList.add("done");
    pasos.listo.classList.add("done");
  } else {
    // CARRITO u otro estado no rastreable
    pasos.pagado.classList.add("active");
  }
}

// --- Barra de progreso: tiempo aproximado restante de preparación ---
// Es enteramente client-side: se basa en (fecha de pago + tiempo estimado
// que calculó el backend) vs. la hora actual. No requiere llamadas al
// servidor para animarse; los cambios de ESTADO sí llegan por socket.
function actualizarBarraProgreso(pedido, estado) {
  clearInterval(intervaloBarra);

  const wrap = document.getElementById("progress-wrap");
  const fill = document.getElementById("progress-fill");
  const texto = document.getElementById("progress-text");
  const porcentaje = document.getElementById("progress-percent");

  if (estado === "ENTREGADO") {
    wrap.style.display = "none";
    return;
  }

  if (estado === "LISTO") {
    wrap.style.display = "block";
    fill.style.width = "100%";
    porcentaje.textContent = "100%";
    texto.textContent = "¡Tu orden está lista!";
    return;
  }

  if (!pedido.tiempoEstimadoMin || !pedido.fecha) {
    wrap.style.display = "none";
    return;
  }

  wrap.style.display = "block";
  const inicio = new Date(pedido.fecha).getTime();
  const totalMs = pedido.tiempoEstimadoMin * 60 * 1000;

  const tick = () => {
    const transcurrido = Date.now() - inicio;
    const pct = Math.max(0, Math.min(100, (transcurrido / totalMs) * 100));
    fill.style.width = `${pct.toFixed(0)}%`;
    porcentaje.textContent = `${pct.toFixed(0)}%`;

    const restanteMs = Math.max(0, totalMs - transcurrido);
    const restanteMin = Math.ceil(restanteMs / 60000);

    if (pct >= 100) {
      texto.textContent = "Tu orden está por salir, casi lista...";
    } else if (restanteMin <= 1) {
      texto.textContent = "Menos de 1 minuto restante";
    } else {
      texto.textContent = `Aprox. ${restanteMin} min restantes`;
    }
  };

  tick();
  intervaloBarra = setInterval(tick, 1000);
}