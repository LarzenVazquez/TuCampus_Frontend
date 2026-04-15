import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../sessionManager.js";
import { toast } from "../toast.js";

export const adminController = {
  /**
   * Inicialización principal del panel administrativo
   */
  async init() {
    const user = sessionManager.getUser();
    if (!user) {
      console.error("Acceso denegado: No hay sesión activa.");
      return;
    }

    const rol = user.rol ? user.rol.trim() : "";

    try {
      // 1. Cargar Pedidos de Cocina (Prioridad absoluta para ambos roles)
      await this.loadKitchenOrders();

      // 2. Cargar módulos de administración extendida solo si es Admin Maestro
      if (rol === "A") {
        await this.initAdminExtensions();
      }

      // 3. Configurar autorefresco de la tabla cada 30 segundos
      this.setupAutoRefresh();
    } catch (error) {
      console.error("Error en la inicialización del AdminController:", error);
    }
  },

  /**
   * Gestión del Monitor de Cocina (KDS)
   */
  async loadKitchenOrders() {
    const tbody = document.querySelector("#kitchen-table tbody");
    if (!tbody) return;

    try {
      const orders = await apiService.orders.getKitchenOrders();

      if (!orders || orders.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align:center; padding: 40px; color: var(--text-secondary);">
                    <i class="fa-solid fa-clock" style="display:block; font-size: 24px; margin-bottom: 10px; opacity: 0.5;"></i>
                    No hay pedidos pendientes en este momento
                </td>
            </tr>`;
        return;
      }

      tbody.innerHTML = orders
        .map(
          (o) => `
        <tr id="order-${o._id}">
            <td style="font-weight: 900; color: var(--accent); font-family: 'Inter', sans-serif;">
                #${o._id.slice(-4).toUpperCase()}
            </td>
            <td>
                <div style="display:flex; flex-direction:column; gap:6px;">
                    ${o.items
                      .map(
                        (i) => `
                        <div style="display:flex; align-items:center; gap:8px;">
                            <b class="qty" style="background: var(--elevated); padding: 2px 6px; border-radius: 4px; font-size: 12px; border: 1px solid var(--border);">${i.cantidad}x</b>
                            <span style="font-size: 14px; font-weight: 600;">${i.nombre}</span>
                        </div>
                    `,
                      )
                      .join("")}
                </div>
            </td>
            <td>
                <span class="badge" style="background: rgba(16, 185, 129, 0.1); color: var(--success); border: 1px solid rgba(16, 185, 129, 0.2); padding: 5px 10px; border-radius: 8px; font-size: 11px; font-weight: 800; letter-spacing: 0.5px;">
                    <i class="fa-solid fa-check-double" style="margin-right: 4px;"></i> PAGADO
                </span>
            </td>
            <td style="font-size: 13px; color: var(--text-secondary); font-weight: 600;">
                ${new Date(o.fecha).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </td>
            <td style="font-weight: 700; font-size: 15px;">$${o.total.toFixed(2)}</td>
            <td>
                <button class="action-ready-btn" 
                        onclick="adminController.completeOrder('${o._id}', this)"
                        style="background: var(--accent); color: white; border: none; padding: 10px 16px; border-radius: 12px; cursor: pointer; font-weight: 700; transition: all 0.3s ease; display: flex; align-items: center; gap: 8px;">
                    <i class="fa-solid fa-concierge-bell"></i> Listo
                </button>
            </td>
        </tr>
      `,
        )
        .join("");
    } catch (e) {
      console.error("Fallo al obtener pedidos:", e);
      tbody.innerHTML = `<tr><td colspan="6" style="color: var(--danger); text-align:center; padding: 20px;">Error de conexión con el servidor de cocina</td></tr>`;
    }
  },

  /**
   * Finalizar un pedido
   */
  async completeOrder(id, btn) {
    if (!confirm("¿Confirmas que este pedido está listo para entrega?")) return;

    try {
      // Feedback visual inmediato
      btn.disabled = true;
      btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Procesando...`;
      btn.style.opacity = "0.7";

      await apiService.orders.markAsReady(id);

      toast.success(`Pedido #${id.slice(-4).toUpperCase()} completado`);

      // Animación de salida de la fila antes de recargar
      const row = document.getElementById(`order-${id}`);
      if (row) {
        row.style.transition = "all 0.4s ease";
        row.style.opacity = "0";
        row.style.transform = "translateX(20px)";
        setTimeout(() => this.loadKitchenOrders(), 400);
      } else {
        await this.loadKitchenOrders();
      }
    } catch (e) {
      btn.disabled = false;
      btn.innerHTML = `<i class="fa-solid fa-check"></i> Listo`;
      btn.style.opacity = "1";
      toast.error("No se pudo actualizar el estado del pedido");
    }
  },

  /**
   * Inicializa funciones exclusivas de Administrador (Marketplace, IA, Verificaciones)
   */
  async initAdminExtensions() {
    // 1. Moderación de Marketplace
    const marketContainer = document.getElementById("market-admin-container");
    if (marketContainer) {
      try {
        const items = await apiService.market.getAll();
        console.log(
          `Cargados ${items.length} productos del Marketplace para revisión.`,
        );
        // Aquí llamarías a renderMarketplaceItems(items) si tuvieras la función
      } catch (e) {
        console.warn("Error cargando Marketplace en admin");
      }
    }

    // 2. Control de IA
    // Aquí puedes inicializar listeners para toggles de IA si los tienes en el DOM
  },

  /**
   * Configura el refresco automático de la interfaz
   */
  setupAutoRefresh() {
    // Limpiar intervalo previo si existe para evitar duplicados
    if (window.adminRefreshInterval) clearInterval(window.adminRefreshInterval);

    window.adminRefreshInterval = setInterval(() => {
      // Solo refrescar si la pestaña está activa para ahorrar recursos
      if (!document.hidden) {
        this.loadKitchenOrders();
      }
    }, 30000); // 30 segundos
  },

  /**
   * Toggle manual para funciones de IA
   */
  async updateIAStatus(feature, isEnabled) {
    try {
      // await apiService.ia.updateConfig({ feature, isEnabled });
      toast.success(`IA: ${feature} ${isEnabled ? "activada" : "desactivada"}`);
    } catch (e) {
      toast.error("Fallo al actualizar configuración de IA");
    }
  },
};

// Exposición global
window.adminController = adminController;
