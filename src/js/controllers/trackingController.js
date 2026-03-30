import { apiService } from "../../services/apiservices.js";
import { toast } from "../toast.js";

document.addEventListener("DOMContentLoaded", () => {
  revisarEstadoPedido();
  // Revisar cada 5 segundos
  setInterval(revisarEstadoPedido, 5000); 
});

let estadoAnterior = ""; // Para saber si acaba de cambiar

async function revisarEstadoPedido() {
  try {
    const pedidos = await apiService.orders.getMyOrders();
    
    if (pedidos.length === 0) return; // No ha comprado nada
    
    // Tomamos el pedido más reciente (el que está hasta arriba)
    const pedidoActual = pedidos[0];
    const estadoActual = pedidoActual.status;

    // Si el estado cambió a "LISTO" y no lo habíamos notificado
    if (estadoActual === "LISTO" && estadoAnterior !== "LISTO") {
      estadoAnterior = "LISTO";
      
      // ¡AQUÍ ESTÁ LA NOTIFICACIÓN! (Puedes cambiar el alert por un modal bonito)
      toast.success(`🔔 ¡TU PEDIDO #${pedidoActual._id.slice(-5).toUpperCase()} ESTÁ LISTO!\nPasa a la barra a recogerlo mostrando tu QR.`);
      
      // Actualizamos tu UI (Encendemos la bolita verde en tracking.html)
      // (Aquí puedes agregar la lógica para iluminar la clase .active en tu HTML)
      document.body.style.border = "4px solid var(--success)"; // Efecto visual rápido
    }

    // Guardamos el estado para la próxima revisión
    estadoAnterior = estadoActual;

  } catch (error) {
    console.error("Error al rastrear pedido:", error);
  }
}