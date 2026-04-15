import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../../js/sessionManager.js";

export const adminController = {
  async init() {
    const user = sessionManager.getUser();
    if (!user) return;
    const rol = user.rol ? String(user.rol).trim() : "";

    // 1. Inyectar Header (Común para ambos pero con datos del user)
    this.renderHeader(user);

    // 2. Inyectar Estructura según Rol
    if (rol === "A") {
      this.renderAdminLayout();
      await this.loadAdminData();
    } else {
      this.renderKitchenLayout();
      await this.loadKitchenOrders();
    }
  },

  renderHeader(user) {
    const header = document.getElementById("admin-header-content");
    header.innerHTML = `
      <div class="admin-header" style="display:flex; justify-content:space-between; align-items:flex-end; margin-bottom:40px;">
        <div>
          <h1 style="font-size:32px; font-weight:900;">Hola, ${user.nombre.split(" ")[0]}</h1>
          <p style="color:var(--text-secondary)">Panel de control operativo</p>
        </div>
        <div class="header-user-card" style="display:flex; align-items:center; gap:15px; background:var(--surface); padding:10px 20px; border-radius:50px; border:1px solid var(--border);">
          <div style="text-align:right">
            <p style="font-size:14px; font-weight:700; margin:0;">${user.nombre}</p>
            <p style="font-size:11px; color:var(--accent); margin:0;">${user.rol === "A" ? "Administrador" : "Staff Cocina"}</p>
          </div>
          <div class="user-avatar-circle" style="width:40px; height:40px; background:var(--bg-primary); border-radius:50%; display:flex; align-items:center; justify-content:center; border:2px solid var(--accent);">
            <i class="fa-solid fa-user-tie"></i>
          </div>
        </div>
      </div>
    `;
  },

  renderAdminLayout() {
    const container = document.getElementById("dynamic-content");
    container.innerHTML = `
      <section class="stats-grid" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:20px; margin-bottom:30px;">
        <div class="stat-card">${this.statTpl("Ventas Totales", "stat-sales", "fa-dollar-sign", "var(--success)")}</div>
        <div class="stat-card">${this.statTpl("Pedidos Hoy", "stat-orders", "fa-receipt", "var(--accent)")}</div>
        <div class="stat-card">${this.statTpl("Comunidad", "stat-users", "fa-users", "var(--accent)")}</div>
      </section>
      
      <h2 style="font-weight:800; margin-bottom:20px;">Últimos Pedidos</h2>
      <div class="tc-table-container">${this.tableTpl()}</div>
    `;
  },

  renderKitchenLayout() {
    const container = document.getElementById("dynamic-content");
    container.innerHTML = `
      <div style="display:flex; align-items:center; gap:10px; margin-bottom:20px;">
        <h2 style="font-weight:800; margin:0;">Monitor de Cocina</h2>
        <span style="background:#ef4444; color:white; padding:2px 8px; border-radius:4px; font-size:10px; font-weight:900;">LIVE</span>
      </div>
      <div class="tc-table-container">${this.tableTpl()}</div>
    `;
  },

  // Templates auxiliares para no repetir código
  statTpl(label, id, icon, color) {
    return `
      <div style="display:flex; justify-content:space-between; margin-bottom:10px;">
        <span style="color:var(--text-secondary); font-size:13px;">${label}</span>
        <i class="fa-solid ${icon}" style="color:${color}"></i>
      </div>
      <p id="${id}" style="font-size:24px; font-weight:900; margin:0;">--</p>
    `;
  },

  tableTpl() {
    return `
      <table id="kitchen-table">
        <thead>
          <tr>
            <th>Orden</th><th>Detalle</th><th>Estado</th><th>Hora</th><th>Acción</th>
          </tr>
        </thead>
        <tbody></tbody>
      </table>
    `;
  },

  async loadAdminData() {
    try {
      const stats = await apiService.orders.getGlobalStats();
      const comm = await apiService.admin.getStats();
      document.getElementById("stat-sales").textContent =
        `$${stats.ingresosTotales.toFixed(2)}`;
      document.getElementById("stat-orders").textContent = stats.pedidosHoy;
      document.getElementById("stat-users").textContent = comm.usuariosTotal;
      await this.loadKitchenOrders();
    } catch (e) {
      console.error(e);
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
          <td>${o.items.map((i) => `<div>${i.cantidad}x ${i.nombre}</div>`).join("")}</td>
          <td><span class="badge" style="background:var(--accent-alpha); color:var(--accent); padding:4px 8px; border-radius:4px; font-size:11px;">PAGADO</span></td>
          <td>${new Date(o.fecha).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</td>
          <td><button class="action-ready-btn" onclick="adminController.completeOrder('${o._id}')">Listo</button></td>
        </tr>
      `,
        )
        .join("");
    } catch (e) {
      tbody.innerHTML = "<tr><td colspan='5'>Sin pedidos</td></tr>";
    }
  },
};

window.adminController = adminController;
