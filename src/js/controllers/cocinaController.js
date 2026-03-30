import { apiService } from "../../services/apiservices.js";
import { toast } from "../toast.js"

// La hacemos global conectándola a "window"
window.marcarPedidoListo = async (orderId) => {
  try {
    // 1. Le avisa al backend que ya está listo
    await apiService.orders.markAsReady(orderId);
    
    // 2. Refresca la pantalla inmediatamente (el pedido desaparecerá de aquí)
    cargarPedidosCocina(); 
  } catch (error) {
    toast.error("Hubo un error al marcar la orden.");
    console.error(error);
  }
};

document.addEventListener("DOMContentLoaded", () => {
  cargarPedidosCocina();
  // Polling: Auto-actualiza la pantalla de cocina cada 10 segundos
  setInterval(cargarPedidosCocina, 10000); 
});

async function cargarPedidosCocina() {
  const contenedor = document.getElementById("kds-container");
  const statusPill = document.getElementById("kds-status");
  
  try {
    const pedidos = await apiService.orders.getKitchenOrders();
    
    // Feedback visual de que se actualizó con éxito
    if(statusPill) {
        statusPill.innerHTML = '<i class="fa-solid fa-check"></i> Actualizado';
        setTimeout(() => statusPill.innerHTML = '<i class="fa-solid fa-wifi"></i> Conectado', 2000);
    }

    if (pedidos.length === 0) {
      contenedor.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 60px 20px; background: var(--bg-secondary); border-radius: 16px; border: 1px dashed var(--border);">
          <i class="fa-solid fa-utensils" style="font-size: 3rem; color: var(--text-secondary); margin-bottom: 20px;"></i>
          <h3 style="color: var(--text-primary); margin-bottom: 10px;">Sin pedidos pendientes</h3>
          <p style="color: var(--text-secondary);">Todo está tranquilo por ahora.</p>
        </div>`;
      return;
    }

    contenedor.innerHTML = ""; // Limpiar antes de pintar

    pedidos.forEach(pedido => {
      const orderIdVisual = pedido._id.slice(-5).toUpperCase();
      const horaPedido = new Date(pedido.fecha).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});

      let itemsHTML = "";
      pedido.items.forEach(item => {
        itemsHTML += `
          <div style="display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid var(--border);">
            <div style="display: flex; gap: 12px; align-items: center;">
              <span style="background: var(--bg-primary); color: var(--accent); font-weight: 900; padding: 4px 10px; border-radius: 6px; font-size: 14px;">x${item.cantidad}</span>
              <span style="font-weight: 600; color: var(--text-primary);">${item.nombre}</span>
            </div>
          </div>
        `;
      });

      // Crear el Ticket usando tu clase tc-card
      const ticket = document.createElement("div");
      ticket.className = "tc-card"; // <-- Tu clase mágica para el tema claro/oscuro
      ticket.style = "padding: 25px; display: flex; flex-direction: column; border: 1px solid var(--border);";
      
      ticket.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
          <h3 style="margin: 0; font-size: 1.3rem; color: var(--text-primary);">#ORD-${orderIdVisual}</h3>
          <span class="status-pill status-pending" style="font-size: 0.85rem;">
            <i class="fa-regular fa-clock"></i> ${horaPedido}
          </span>
        </div>
        
        <div style="flex-grow: 1; margin-bottom: 25px;">
          ${itemsHTML}
        </div>

        <button class="tc-btn-main" onclick="marcarPedidoListo('${pedido._id}')" style="width: 100%; border-radius: 10px;">
  <i class="fa-solid fa-bell"></i> LLAMAR AL ALUMNO
</button>
      `;
      
      contenedor.appendChild(ticket);
    });

  } catch (error) {
    console.error("Error al cargar KDS:", error);
    if(statusPill) {
        statusPill.className = "status-pill";
        statusPill.style.background = "rgba(239, 68, 68, 0.1)";
        statusPill.style.color = "#ef4444";
        statusPill.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Desconectado';
    }
  }
}