import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../../js/sessionManager.js";
import { toast } from "../toast.js";

export const adminController = {
  async init() {
    const user = sessionManager.getUser();
    if (!user) return;
    const rol = user.rol.trim();

    // 1. Configurar Visibilidad de Módulos en el Sidebar
    this.renderSidebarByRole(rol);

    // 2. Cargar Datos según Rol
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
        <li id="link-products"><a href="/admin/productos.html"><i class="fa-solid fa-utensils"></i> Productos</a></li>
        <li id="link-marketplace"><a href="/admin/marketplace.html"><i class="fa-solid fa-shop"></i> Marketplace</a></li>
      `;
    } else if (rol === "A_C") {
      menuItems.innerHTML = `
        <li id="link-dashboard"><a href="/admin/index.html"><i class="fa-solid fa-kitchen-set"></i> Cocina</a></li>
        <li id="link-products"><a href="/admin/productos.html"><i class="fa-solid fa-utensils"></i> Mi Menú</a></li>
        <li id="link-ia"><a href="/admin/ia-config.html"><i class="fa-solid fa-brain"></i> Gestión IA</a></li>
      `;
    }
  },

  // --- LÓGICA PARA ADMIN MAESTRO (A) ---
  async loadAdminMasterData() {
    await this.loadStats();
    await this.loadCommunityStats();
    // Nuevo: Cargar vista de Marketplace (solo lectura) si estamos en esa sección
    if (window.location.pathname.includes("marketplace.html")) {
      await this.loadMarketplaceOverview();
    }
  },

  async loadMarketplaceOverview() {
    const container = document.getElementById("marketplace-admin-list");
    if (!container) return;

    try {
      // Usamos el GET global del marketplace
      const items = await apiService.market.getAll();
      container.innerHTML = items
        .map(
          (item) => `
        <div class="tc-card" style="display:flex; justify-content:space-between; align-items:center; padding:15px; margin-bottom:10px;">
          <div>
            <h4 style="margin:0">${item.nombre}</h4>
            <small>Estado: <b>${item.estado}</b> | Vendedor: ${item.vendedorNombre || "Usuario"}</small>
          </div>
          <span class="badge" style="background:${item.estado === "activo" ? "#10b981" : "#f59e0b"}">${item.estado}</span>
        </div>
      `,
        )
        .join("");
    } catch (e) {
      console.error("Error al cargar marketplace", e);
    }
  },

  // --- LÓGICA PARA ADMIN CAFETERÍA (A_C) ---
  async loadKitchenData() {
    await this.loadStats();
    await this.loadKitchenOrders();
    // Nuevo: Si está en la página de IA, cargar resultados
    if (window.location.pathname.includes("ia-config.html")) {
      await this.loadIAResults();
    }
  },

  async loadIAResults() {
    const container = document.getElementById("ia-results-container");
    if (!container) return;

    try {
      const data = await apiService.ia.getResults();
      const sugerencias = data.sugerencias || [];

      container.innerHTML = `
        <div style="margin-bottom:20px; display:flex; gap:10px;">
          <button onclick="adminController.handleIATrain()" class="tc-btn-main" style="background:#8b5cf6">Entrenar IA</button>
          <button onclick="adminController.handleIAReset()" class="tc-btn-main" style="background:var(--error)">Reiniciar IA</button>
        </div>
        <table class="tc-table">
          <thead>
            <tr><th>Producto</th><th>Score</th><th>Tipo</th></tr>
          </thead>
          <tbody>
            ${sugerencias.map((s) => `<tr><td>${s.nombre_producto}</td><td>${(s.score_relevancia * 100).toFixed(1)}%</td><td>${s.tipo}</td></tr>`).join("")}
          </tbody>
        </table>
      `;
    } catch (e) {
      toast.error("Error al cargar resultados de IA");
    }
  },

  async handleIATrain() {
    try {
      toast.info("Entrenando red neuronal...");
      await apiService.ia.train();
      toast.success("IA Entrenada con éxito");
      this.loadIAResults();
    } catch (e) {
      toast.error("Error al entrenar");
    }
  },

  async handleIAReset() {
    if (
      !confirm(
        "¿Seguro que quieres reiniciar la IA? Esto borrará el aprendizaje actual.",
      )
    )
      return;
    try {
      await apiService.ia.reset();
      toast.success("IA Reiniciada");
      this.loadIAResults();
    } catch (e) {
      toast.error("Error al reiniciar");
    }
  },

  // --- MÉTODOS EXISTENTES (STATS Y PEDIDOS) ---
  async loadStats() {
    try {
      const stats = await apiService.admin.getGlobalStats();
      document.getElementById("stat-sales").textContent =
        `$${stats.ventasHoy || 0}`;
      document.getElementById("stat-orders").textContent =
        stats.pedidosHoy || 0;
      document.getElementById("stat-stock").textContent =
        `${stats.stockBajo || 0} Items`;
    } catch (e) {
      console.warn("Error en stats");
    }
  },

  async loadCommunityStats() {
    const element = document.getElementById("stat-users");
    if (!element) return;
    try {
      const stats = await apiService.admin.getStats();
      element.textContent = stats.usuariosTotal || 0;
    } catch (e) {
      console.warn("Error en MySQL stats");
    }
  },

  async loadKitchenOrders() {
    const tbody = document.querySelector("#kitchen-table tbody");
    if (!tbody) return;
    try {
      const orders = await apiService.orders.getKitchenOrders();
      tbody.innerHTML = orders
        .map(
          (o) => `
        <tr>
          <td>#${o._id.slice(-4).toUpperCase()}</td>
          <td>${o.items.map((i) => i.nombre).join(", ")}</td>
          <td><span class="badge" style="background:#10b981; color:white;">PAGADO</span></td>
          <td>${new Date(o.fecha).toLocaleTimeString()}</td>
          <td>$${o.total.toFixed(2)}</td>
          <td><button class="action-ready-btn" onclick="adminController.completeOrder('${o._id}')">Listo</button></td>
        </tr>
      `,
        )
        .join("");
    } catch (e) {
      tbody.innerHTML =
        "<tr><td colspan='6'>No hay pedidos pendientes</td></tr>";
    }
  },

  async completeOrder(id) {
    try {
      await apiService.orders.markAsReady(id);
      toast.success("Pedido listo para entrega");
      this.loadKitchenOrders();
    } catch (e) {
      toast.error("Error al actualizar pedido");
    }
  },
};

window.adminController = adminController;
