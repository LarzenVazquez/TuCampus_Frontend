import { apiService } from "../../services/apiservices.js";

// Exponemos la función al objeto global para que el "onclick" del HTML la encuentre
window.marcarPedidoListo = async (orderId) => {
  const btn = event?.currentTarget; // Capturamos el botón que lanzó el evento

  try {
    if (btn) {
      btn.disabled = true;
      btn.innerHTML =
        '<i class="fa-solid fa-spinner fa-spin"></i> Procesando...';
    }

    // 1. Notifica al backend (Cambia status de 'pagado' a 'listo')
    await apiService.orders.markAsReady(orderId);

    // 2. Refresca la lista de órdenes pendientes
    await cargarPedidosCocina();
  } catch (error) {
    alert("No se pudo marcar la orden como lista.");
    console.error("Error KDS:", error);
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-bell"></i> LLAMAR AL ALUMNO';
    }
  }
};

document.addEventListener("DOMContentLoaded", () => {
  // Carga inicial
  cargarPedidosCocina();

  // Polling: Actualiza cada 10 segundos para ver pedidos nuevos
  const kdsInterval = setInterval(cargarPedidosCocina, 10000);

  // Limpiar intervalo si el usuario sale de la página (buena práctica)
  window.addEventListener("unload", () => clearInterval(kdsInterval));
});

async function cargarPedidosCocina() {
  const contenedor = document.getElementById("kds-container");
  const statusPill = document.getElementById("kds-status");

  if (!contenedor) return;

  try {
    // Obtenemos solo pedidos con status 'pagado' (pendientes de cocina)
    const pedidos = await apiService.orders.getKitchenOrders();

    // Feedback visual de conexión
    if (statusPill) {
      statusPill.style.color = "var(--accent)";
      statusPill.innerHTML =
        '<i class="fa-solid fa-circle-check"></i> En línea';
    }

    // Si no hay pedidos
    if (!pedidos || pedidos.length === 0) {
      contenedor.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 80px 20px; background: var(--bg-secondary); border-radius: 20px; border: 2px dashed var(--border);">
          <i class="fa-solid fa-utensils" style="font-size: 3.5rem; color: var(--text-secondary); opacity: 0.3; margin-bottom: 20px;"></i>
          <h3 style="color: var(--text-primary);">Cocina despejada</h3>
          <p style="color: var(--text-secondary);">No hay pedidos pendientes por ahora.</p>
        </div>`;
      return;
    }

    contenedor.innerHTML = ""; // Limpiar el tablero

    pedidos.forEach((pedido) => {
      // ID corto para que los de cocina lo griten rápido
      const orderIdVisual = pedido._id.slice(-5).toUpperCase();
      const horaPedido = new Date(pedido.fecha).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });

      // Generar lista de productos del ticket
      const itemsHTML = pedido.items
        .map(
          (item) => `
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid var(--border);">
          <div style="display: flex; gap: 12px; align-items: center;">
            <span style="background: var(--bg-primary); color: var(--accent); font-weight: 900; padding: 4px 12px; border-radius: 8px; font-size: 14px;">
              ${item.cantidad}
            </span>
            <span style="font-weight: 600; color: var(--text-primary); font-size: 1.1rem;">${item.nombre}</span>
          </div>
        </div>
      `,
        )
        .join("");

      // Crear la Card del ticket
      const ticket = document.createElement("div");
      ticket.className = "tc-card";
      ticket.style =
        "padding: 25px; display: flex; flex-direction: column; border: 2px solid var(--border); transition: 0.3s; position: relative; overflow: hidden;";

      ticket.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 15px;">
          <div>
            <h3 style="margin: 0; font-size: 1.4rem; color: var(--text-primary);">#${orderIdVisual}</h3>
            <small style="color: var(--text-secondary); font-weight: 600;">${pedido.usuarioNombre || "Cliente"}</small>
          </div>
          <span style="background: var(--bg-primary); color: var(--text-secondary); padding: 5px 10px; border-radius: 8px; font-size: 0.8rem; font-weight: 700;">
            <i class="fa-regular fa-clock"></i> ${horaPedido}
          </span>
        </div>
        
        <div style="flex-grow: 1; margin-bottom: 20px;">
          ${itemsHTML}
        </div>

        <button class="tc-btn-main" onclick="marcarPedidoListo('${pedido._id}')" style="width: 100%; padding: 15px; font-weight: 800; border-radius: 12px; font-size: 1rem;">
          <i class="fa-solid fa-bell"></i> NOTIFICAR LISTO
        </button>
      `;

      contenedor.appendChild(ticket);
    });
  } catch (error) {
    console.error("Error al cargar KDS:", error);
    if (statusPill) {
      statusPill.style.color = "#ef4444";
      statusPill.innerHTML =
        '<i class="fa-solid fa-triangle-exclamation"></i> Error de conexión';
    }
  }
}
