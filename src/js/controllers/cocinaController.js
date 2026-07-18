import { apiService } from "../../services/apiservices.js";
import { toast } from "../toast.js";
import { socket } from "../../services/socketService.js"; 

// 1. Declaramos el audio globalmente para que no se recargue a cada rato
const audioCampana = new Audio('/assets/sounds/bell.mp3');

window.marcarPedidoListo = async (orderId) => {
  const btn = event?.currentTarget;
  try {
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Procesando...';
    }

    await apiService.orders.markAsReady(orderId);
    toast.success("¡Pedido marcado como listo! El alumno ha sido notificado.");
    await cargarPedidosCocina();
  } catch (error) {
    console.error("Error KDS:", error);
    toast.error(error.response?.data?.message || "No se pudo marcar la orden como lista.");
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-bell"></i> NOTIFICAR LISTO';
    }
  }
};

document.addEventListener("DOMContentLoaded", () => {
  cargarPedidosCocina();

  const kdsInterval = setInterval(cargarPedidosCocina, 10000);
  window.addEventListener("unload", () => clearInterval(kdsInterval));

  // 2. ✨ EL HACK: Desbloquear el audio con el primer clic en la pantalla
  document.body.addEventListener('click', () => {
    // Intentamos reproducir y pausar súper rápido en silencio para que Chrome nos dé permiso
    audioCampana.play().then(() => {
        audioCampana.pause();
        audioCampana.currentTime = 0;
    }).catch(e => {});
  }, { once: true }); // El "once: true" hace que este evento solo se dispare 1 vez en la vida

 // --- ESCUCHAR NUEVAS ÓRDENES ---
  socket.on("nueva_orden_kds", (nuevaOrden) => {
    console.log("¡Llegó una orden a la cocina!", nuevaOrden);
    toast.info(`¡Nueva orden de ${nuevaOrden.usuario || 'un alumno'}!`);
    
    // 3. Reproducir el sonido ya desbloqueado
    try {
      audioCampana.currentTime = 0;
      audioCampana.play();
    } catch(e) {
      console.warn("El navegador sigue bloqueando el sonido.");
    }

    const contenedor = document.getElementById("kds-container");
    if (contenedor) {
      const mensajeVacio = contenedor.querySelector("h3");
      if (mensajeVacio && mensajeVacio.textContent === "Cocina despejada") {
        contenedor.innerHTML = "";
      }
      crearTarjetaHTML(nuevaOrden, contenedor, true);
    }
  });
});

async function cargarPedidosCocina() {
  const contenedor = document.getElementById("kds-container");
  const statusPill = document.getElementById("kds-status");
  if (!contenedor) return;

  try {
    const pedidos = await apiService.orders.getKitchenOrders();

    if (statusPill) {
      statusPill.style.color = "var(--accent)";
      statusPill.innerHTML = '<i class="fa-solid fa-circle-check"></i> En línea';
    }

    if (!pedidos || pedidos.length === 0) {
      contenedor.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 80px 20px; background: var(--bg-secondary); border-radius: 20px; border: 2px dashed var(--border);">
          <i class="fa-solid fa-utensils" style="font-size: 3.5rem; color: var(--text-secondary); opacity: 0.3; margin-bottom: 20px;"></i>
          <h3 style="color: var(--text-primary);">Cocina despejada</h3>
          <p style="color: var(--text-secondary);">No hay pedidos pendientes por ahora.</p>
        </div>`;
      return;
    }

    contenedor.innerHTML = ""; 
    pedidos.forEach((pedido) => crearTarjetaHTML(pedido, contenedor, false));

  } catch (error) {
    console.error("Error al cargar KDS:", error);
    if (statusPill) {
      statusPill.style.color = "#ef4444";
      statusPill.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Error de conexión';
    }
  }
}

function crearTarjetaHTML(pedido, contenedor, alPrincipio = false) {
  // Prisma/PostgreSQL expone el identificador como `id`, no `_id`
  // (`_id` es convención de MongoDB, remanente de una versión anterior).
  const orderIdVisual = pedido.id.slice(-5).toUpperCase();
  const horaPedido = new Date(pedido.fecha).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  const esBeca = pedido.tipo === "Beca";

  const itemsHTML = pedido.items.map((item) => `
    <div style="display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid var(--border);">
      <div style="display: flex; gap: 12px; align-items: center;">
        <span style="background: var(--bg-primary); color: var(--accent); font-weight: 900; padding: 4px 12px; border-radius: 8px; font-size: 14px;">
          ${item.cantidad}
        </span>
        <span style="font-weight: 600; color: var(--text-primary); font-size: 1.1rem;">${item.nombre}</span>
      </div>
    </div>
  `).join("");

  const ticket = document.createElement("div");
  ticket.className = "tc-card";
  ticket.style = `padding: 25px; display: flex; flex-direction: column; border: 2px solid ${esBeca ? "var(--success)" : "var(--border)"}; transition: 0.3s; position: relative; overflow: hidden; background: var(--bg-secondary); border-radius: 20px;`;

  ticket.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 15px;">
      <div>
        <div style="display: flex; align-items: center; gap: 8px;">
          <h3 style="margin: 0; font-size: 1.4rem; color: var(--text-primary);">#${orderIdVisual}</h3>
          ${esBeca ? `
            <span style="display: inline-flex; align-items: center; gap: 4px; background: var(--success); color: white; padding: 3px 10px; border-radius: 999px; font-size: 0.75rem; font-weight: 800; text-transform: uppercase;">
              <i class="fa-solid fa-graduation-cap"></i> Beca
            </span>
          ` : ""}
        </div>
        <small style="color: var(--text-secondary); font-weight: 600;">${pedido.usuarioNombre || pedido.usuario || "Alumno"}</small>
      </div>
      <span style="background: var(--bg-primary); color: var(--text-secondary); padding: 5px 10px; border-radius: 8px; font-size: 0.8rem; font-weight: 700;">
        <i class="fa-regular fa-clock"></i> ${horaPedido}
      </span>
    </div>
    
    <div style="flex-grow: 1; margin-bottom: 20px;">
      ${itemsHTML}
    </div>

    <button class="tc-btn-main" onclick="marcarPedidoListo('${pedido.id}')" style="width: 100%; padding: 15px; font-weight: 800; border-radius: 12px; font-size: 1rem; cursor: pointer; background: var(--accent); color: white; border: none;">
      <i class="fa-solid fa-bell"></i> NOTIFICAR LISTO
    </button>
  `;

  if (alPrincipio) {
    contenedor.prepend(ticket);
  } else {
    contenedor.appendChild(ticket);
  }
}