import { apiService } from "../../services/apiservices.js";

document.addEventListener("DOMContentLoaded", () => {
  // Primera revision inmediata
  revisarEstadoPedido();

  // Polling: Revisar cada 10 segundos para no saturar el cliente
  const trackingInterval = setInterval(revisarEstadoPedido, 10000);

  // Limpieza al salir de la pagina
  window.addEventListener("unload", () => clearInterval(trackingInterval));
});

let ultimoEstadoRegistrado = "";

async function revisarEstadoPedido() {
  try {
    const pedidos = await apiService.orders.getMyOrders();

    // Si no hay pedidos, no hay nada que rastrear
    if (!pedidos || pedidos.length === 0) return;

    // Tomamos el pedido mas reciente
    const pedidoActual = pedidos[0];
    const estadoActual = pedidoActual.status; // Esperamos: 'pagado', 'listo' o 'entregado'

    // 1. Actualizar la linea de tiempo en el HTML
    actualizarLineaDeTiempoUI(estadoActual);

    // 2. Notificar si el estado cambio a "LISTO"
    if (estadoActual === "listo" && ultimoEstadoRegistrado !== "listo") {
      notificarPedidoListo(pedidoActual._id);
    }

    // Guardamos el estado para la comparacion en la siguiente vuelta
    ultimoEstadoRegistrado = estadoActual;
  } catch (error) {
    console.error("Error al rastrear el pedido:", error);
  }
}

/**
 * Ilumina los pasos del proceso en el HTML segun el estado del backend
 */
function actualizarLineaDeTiempoUI(estado) {
  // Buscamos los contenedores de los pasos (asegurate que estos IDs existan en tu HTML)
  const stepPagado = document.getElementById("step-pagado");
  const stepCocina = document.getElementById("step-cocina");
  const stepListo = document.getElementById("step-listo");

  // Limpiar clases activas
  [stepPagado, stepCocina, stepListo].forEach((el) =>
    el?.classList.remove("active", "completed"),
  );

  if (estado === "pagado") {
    stepPagado?.classList.add("completed");
    stepCocina?.classList.add("active");
  } else if (estado === "listo") {
    stepPagado?.classList.add("completed");
    stepCocina?.classList.add("completed");
    stepListo?.classList.add("active", "pulse-animation");
  } else if (estado === "entregado") {
    [stepPagado, stepCocina, stepListo].forEach((el) =>
      el?.classList.add("completed"),
    );
  }
}

/**
 * Lanza una alerta visual y sonora cuando el pedido esta listo
 */
function notificarPedidoListo(orderId) {
  const idCorto = orderId.slice(-5).toUpperCase();

  // Alerta del sistema
  alert(
    `¡TU PEDIDO #${idCorto} ESTA LISTO!\nPresenta tu codigo QR en la barra para recogerlo.`,
  );

  // Opcional: Vibracion en moviles si el navegador lo permite
  if (navigator.vibrate) {
    navigator.vibrate([200, 100, 200]);
  }

  // Efecto visual en el body para llamar la atencion
  document.body.style.transition = "border 0.5s ease";
  document.body.style.border = "8px solid #22c55e";
  setTimeout(() => {
    document.body.style.border = "0px solid transparent";
  }, 5000);
}
