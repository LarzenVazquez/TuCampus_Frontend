import { apiService } from "../../services/apiservices.js";
import { toast } from "../toast.js";

document.addEventListener("DOMContentLoaded", () => {
  // Primera revision inmediata al cargar la interfaz
  revisarEstadoPedido();

  // Polling: Revisar cada 10 segundos para actualizar el progreso sin recargar
  const trackingInterval = setInterval(revisarEstadoPedido, 10000);

  // Limpieza del intervalo al salir de la pagina para ahorrar recursos
  window.addEventListener("unload", () => clearInterval(trackingInterval));
});

// Variable para rastrear cambios de estado entre ejecuciones del polling
let ultimoEstadoRegistrado = "";

async function revisarEstadoPedido() {
  try {
    const pedidos = await apiService.orders.getMyOrders();

    // Si no hay pedidos activos, no hay nada que rastrear
    if (!pedidos || pedidos.length === 0) return;

    // Tomamos el pedido mas reciente (el que esta en curso)
    const pedidoActual = pedidos[0];
    const estadoActual = pedidoActual.status?.toLowerCase(); // Estandarizamos a minusculas

    // 1. Actualizar la linea de tiempo visual en el HTML
    actualizarLineaDeTiempoUI(estadoActual);

    // 2. Notificar al usuario solo si el estado cambio a "listo" en esta vuelta
    if (estadoActual === "listo" && ultimoEstadoRegistrado !== "listo") {
      notificarPedidoListo(pedidoActual._id);
    }

    // Guardamos el estado para la comparacion en la siguiente vuelta del polling
    ultimoEstadoRegistrado = estadoActual;
  } catch (error) {
    console.error("Error al rastrear el pedido:", error);
  }
}

/**
 * Ilumina los pasos del proceso en el HTML segun el estado del backend (SQL/Mongo)
 */
function actualizarLineaDeTiempoUI(estado) {
  const stepPagado = document.getElementById("step-pagado");
  const stepCocina = document.getElementById("step-cocina");
  const stepListo = document.getElementById("step-listo");

  // Limpiar clases previas para evitar duplicidad de estilos
  [stepPagado, stepCocina, stepListo].forEach((el) => {
    if (el) {
      el.classList.remove("active", "completed", "pulse-animation");
    }
  });

  // Logica de iluminacion progresiva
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
 * Lanza una notificacion visual y sensorial cuando el pedido esta listo para entrega
 */
function notificarPedidoListo(orderId) {
  const idCorto = orderId.slice(-5).toUpperCase();

  // Notificacion profesional con Toast (sin emojis en el codigo)
  toast.success(
    `SU PEDIDO #${idCorto} ESTA LISTO. Presenta tu codigo QR en la barra para recogerlo.`,
  );

  // Feedback sensorial: Vibracion en dispositivos moviles (si esta disponible)
  if (navigator.vibrate) {
    navigator.vibrate([200, 100, 200]);
  }

  // Efecto visual global: Resaltar temporalmente el borde de la pantalla
  document.body.style.transition = "outline 0.5s ease";
  document.body.style.outline = "8px solid var(--accent)";

  setTimeout(() => {
    document.body.style.outline = "0px solid transparent";
  }, 5000);
}
