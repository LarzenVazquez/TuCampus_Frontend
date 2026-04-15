import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../../js/sessionManager.js";
import { toast } from "../toast.js";

export const adminController = {
  async init() {
    const user = sessionManager.getUser();
    if (!user) return;
    const rol = String(user.rol).trim();

    const container = document.getElementById("dynamic-content");
    container.innerHTML = '<div class="loader-admin">Cargando panel...</div>';

    if (rol === "A_C") {
      await this.renderKitchenInterface(container);
    } else if (rol === "A") {
      await this.renderMasterInterface(container);
    }
  },

  /* ==========================================
     VISTA A_C: CAFETERÍA (IA + PEDIDOS)
     ========================================== */
  async renderKitchenInterface(parent) {
    parent.innerHTML = `
      <div class="ia-controls" style="display:flex; gap:10px; margin-bottom:30px;">
        <button class="btn-primary" id="btn-train-ia" style="padding:10px 20px; cursor:pointer;">
          <i class="fa-solid fa-brain"></i> Entrenar IA
        </button>
        <button class="btn-secondary" id="btn-reset-ia" style="padding:10px 20px; cursor:pointer;">
          <i class="fa-solid fa-rotate-right"></i> Resetear IA
        </button>
      </div>

      <div class="table-section">
        <div style="display:flex; align-items:center; gap:10px; margin-bottom:15px;">
          <h2 style="margin:0; font-weight:800;">Pedidos en Cocina</h2>
          <span class="live-dot" style="background:#ef4444; color:white; padding:2px 8px; border-radius:4px; font-size:10px;">LIVE</span>
        </div>
        <div class="tc-table-container">
          <table>
            <thead>
              <tr>
                <th>Orden</th><th>Detalle</th><th>Hora</th><th>Acción</th>
              </tr>
            </thead>
            <tbody id="kitchen-body"></tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("btn-train-ia").onclick = () =>
      this.handleIATask("train");
    document.getElementById("btn-reset-ia").onclick = () =>
      this.handleIATask("reset");

    await this.loadKitchenOrders();
  },

  /* ==========================================
     VISTA A: MAESTRO (STATS + MARKETPLACE)
     ========================================== */
  async renderMasterInterface(parent) {
    parent.innerHTML = `
      <section class="stats-grid" style="margin-bottom:30px;">
        <div class="stat-card" style="background:var(--surface); padding:20px; border-radius:12px; border:1px solid var(--border); width:fit-content; min-width:200px;">
          <span style="color:var(--text-secondary); font-size:13px; font-weight:600;">Comunidad</span>
          <p id="stat-users" style="font-size:32px; font-weight:900; margin:5px 0;">--</p>
          <small style="color:var(--accent)">Usuarios registrados</small>
        </div>
      </section>

      <div class="table-section">
        <h2 style="margin-bottom:15px; font-weight:800;">Verificación de Marketplace</h2>
        <div class="tc-table-container">
          <table>
            <thead>
              <tr>
                <th>Producto</th><th>Vendedor</th><th>Precio</th><th>Estado</th><th>Acción</th>
              </tr>
            </thead>
            <tbody id="pending-body"></tbody>
          </table>
        </div>
      </div>
    `;

    await this.loadMasterData();
  },

  /* ==========================================
     ACCIONES IA Y PEDIDOS (CAFETERÍA)
     ========================================== */
  async handleIATask(type) {
    try {
      const res =
        type === "train"
          ? await apiService.ia.train()
          : await apiService.ia.reset();
      toast.success(res.message || "Operación completada");
    } catch (e) {
      toast.error("Error en la IA del servidor");
    }
  },

  async loadKitchenOrders() {
    const tbody = document.getElementById("kitchen-body");
    try {
      const orders = await apiService.orders.getKitchen();
      if (!orders || orders.length === 0) {
        tbody.innerHTML =
          '<tr><td colspan="4" style="text-align:center; padding:20px;">No hay pedidos activos</td></tr>';
        return;
      }
      tbody.innerHTML = orders
        .map(
          (o) => `
        <tr>
          <td style="font-weight:700;">#${o._id.slice(-4).toUpperCase()}</td>
          <td>${o.items.map((i) => `<div style="font-size:13px;">${i.cantidad}x ${i.nombre}</div>`).join("")}</td>
          <td>${new Date(o.fecha).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</td>
          <td>
            <button class="action-ready-btn" onclick="adminController.completeOrder('${o._id}')" 
              style="background:var(--accent); color:white; border:none; padding:6px 12px; border-radius:6px; cursor:pointer;">
              Listo
            </button>
          </td>
        </tr>
      `,
        )
        .join("");
    } catch (e) {
      tbody.innerHTML =
        '<tr><td colspan="4">Error al conectar con cocina</td></tr>';
    }
  },

  async completeOrder(id) {
    try {
      await apiService.orders.markAsReady(id);
      toast.success("Pedido marcado como LISTO");
      await this.loadKitchenOrders();
    } catch (e) {
      toast.error("No se pudo actualizar el pedido");
    }
  },

  /* ==========================================
     ACCIONES MAESTRO (MARKETPLACE)
     ========================================== */
  async loadMasterData() {
    try {
      const [stats, pending] = await Promise.all([
        apiService.admin.getStats(),
        apiService.market.getPending(),
      ]);

      document.getElementById("stat-users").textContent =
        stats.usuariosTotal || 0;

      const tbody = document.getElementById("pending-body");
      if (!pending || pending.length === 0) {
        tbody.innerHTML =
          '<tr><td colspan="5" style="text-align:center; padding:20px;">Sin pendientes por revisar</td></tr>';
        return;
      }

      tbody.innerHTML = pending
        .map(
          (item) => `
        <tr>
          <td>${item.titulo}</td>
          <td>${item.nombreVendedor || "Usuario"}</td>
          <td>$${item.precio}</td>
          <td><span style="color:#f59e0b; font-size:12px; font-weight:700;">PENDIENTE</span></td>
          <td>
            <button onclick="adminController.verifyItem('${item._id}')" 
              style="background:var(--success); color:white; border:none; padding:6px 12px; border-radius:6px; cursor:pointer;">
              Aprobar
            </button>
          </td>
        </tr>
      `,
        )
        .join("");
    } catch (e) {
      console.error("Error Master Data:", e);
    }
  },

  async verifyItem(id) {
    try {
      // Usamos patch moderate/:id como está en tus rutas de market
      await apiService.market.moderate(id, { estatus: "activo" });
      toast.success("Producto aprobado con éxito");
      await this.loadMasterData();
    } catch (e) {
      toast.error("Error al aprobar el producto");
    }
  },
};

// Exportar a window para que los onclick de los strings funcionen
window.adminController = adminController;
