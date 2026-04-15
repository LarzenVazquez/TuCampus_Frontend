import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../../js/sessionManager.js";
import { toast } from "../toast.js";

export const adminController = {
  async init() {
    const user = sessionManager.getUser();
    if (!user) return;
    const rol = user.rol.trim();

    this.renderSidebarByRole(rol);

    try {
      if (rol === "A") {
        await this.loadAdminMasterData();
      } else if (rol === "A_C") {
        await this.loadKitchenData();
      }
    } catch (error) {
      console.error("Error en la carga inicial:", error);
    }
  },

  renderSidebarByRole(rol) {
    const menuItems = document.getElementById("admin-menu-items");
    if (!menuItems) return;

    if (rol === "A") {
      menuItems.innerHTML = `
        <li id="link-dashboard"><a href="/admin/index.html"><i class="fa-solid fa-chart-line"></i> Dashboard</a></li>
        <li id="link-users"><a href="/admin/usuarios.html"><i class="fa-solid fa-users"></i> Usuarios</a></li>
        <li id="link-products"><a href="/admin/productos.html"><i class="fa-solid fa-box"></i> Productos</a></li>
        <li id="link-verify"><a href="/admin/verificaciones.html"><i class="fa-solid fa-user-check"></i> Verificaciones</a></li>
        <li id="link-ia"><a href="/admin/ia-control.html"><i class="fa-solid fa-robot"></i> Control IA</a></li>
      `;
    } else {
      menuItems.innerHTML = `
        <li id="link-dashboard"><a href="/admin/index.html"><i class="fa-solid fa-utensils"></i> Cocina</a></li>
      `;
    }
  },

  async loadAdminMasterData() {
    await this.loadOperationalStats();
    await this.loadCommunityStats();
    await this.loadKitchenOrders();
  },

  async loadKitchenData() {
    const statsContainer = document.getElementById("admin-stats-container");
    if (statsContainer) statsContainer.style.display = "none";
    await this.loadKitchenOrders();
  },

  async loadOperationalStats() {
    try {
      const stats = await apiService.orders.getGlobalStats();
      this.updateStatElement(
        "stat-sales",
        `$${(stats.ingresosTotales || 0).toFixed(2)}`,
      );
      this.updateStatElement("stat-orders", stats.pedidosHoy || 0);
      this.updateStatElement("stat-stock", `${stats.stockBajo || 0} Items`);
    } catch (e) {
      console.warn("Error en stats operacionales");
    }
  },

  async loadCommunityStats() {
    try {
      const stats = await apiService.admin.getStats();
      this.updateStatElement("stat-users", stats.usuariosTotal || 0);
    } catch (e) {
      console.warn("Error en stats de comunidad");
    }
  },

  updateStatElement(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  },

  async loadKitchenOrders() {
    const tbody = document.querySelector("#kitchen-table tbody");
    if (!tbody) return;

    try {
      const orders = await apiService.orders.getKitchenOrders();

      tbody.innerHTML = orders
        .map((o) => {
          // Mapeamos los items en divs separados para que no sea un "monton de chingadera"
          const itemsHtml = o.items
            .map(
              (i) => `
          <div class="order-item-row">
            <span class="qty">${i.cantidad || 1}x</span>
            <span class="product-name">${i.nombre}</span>
          </div>
        `,
            )
            .join("");

          const timeHtml = `
          <div class="time-container">
            <div class="time-main">${new Date(o.fecha).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
            <div class="time-relative" style="font-size: 10px; opacity: 0.6;">Hoy</div>
          </div>
        `;

          return `
          <tr>
            <td>
              <div class="order-id">#${o._id.slice(-4).toUpperCase()}</div>
            </td>
            <td>
              <div class="items-list-container">
                ${itemsHtml}
              </div>
            </td>
            <td>
              <div class="status-wrapper">
                <span class="badge status-paid">PAGADO</span>
              </div>
            </td>
            <td>${timeHtml}</td>
            <td>
              <div class="price-tag">$${o.total.toFixed(2)}</div>
            </td>
            <td>
              <div class="actions-container">
                <button class="action-ready-btn" onclick="adminController.completeOrder('${o._id}')">
                  <i class="fa-solid fa-check"></i> Listo
                </button>
              </div>
            </td>
          </tr>
        `;
        })
        .join("");
    } catch (e) {
      tbody.innerHTML =
        "<tr><td colspan='6'><div class='error-msg'>Error al cargar pedidos</div></td></tr>";
    }
  },

  async completeOrder(id) {
    try {
      await apiService.orders.markAsReady(id);
      toast.success("Pedido enviado a despacho");
      this.loadKitchenOrders(); // Recarga solo la tabla, no todo el init
    } catch (e) {
      toast.error("No se pudo completar la orden");
    }
  },
};

window.adminController = adminController;
