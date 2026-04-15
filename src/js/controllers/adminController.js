import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../../js/sessionManager.js";
import { toast } from "../toast.js";

export const adminController = {
  currentSuggestions: [], // Para guardar resultados de consulta IA

  async init() {
    const user = sessionManager.getUser();
    if (!user) return;
    const rol = String(user.rol).trim();

    const container = document.getElementById("dynamic-content");
    container.innerHTML =
      '<div style="text-align:center; padding:50px;"><i class="fa-solid fa-circle-notch fa-spin"></i></div>';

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
      <div class="ia-panel" style="background:var(--surface); padding:25px; border-radius:15px; border:1px solid var(--border); margin-bottom:30px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
          <h2 style="margin:0; font-size:18px;"><i class="fa-solid fa-brain" style="color:var(--accent)"></i> Gestión de IA</h2>
          <div style="display:flex; gap:10px;">
            <button class="btn-primary" onclick="adminController.handleIATask('train')" style="padding:8px 15px; font-size:12px;">Entrenar</button>
            <button class="btn-secondary" onclick="adminController.handleIATask('reset')" style="padding:8px 15px; font-size:12px;">Reset</button>
          </div>
        </div>

        <div class="ia-search-box" style="display:flex; gap:10px; margin-bottom:15px;">
          <input type="text" id="ia-admin-query" placeholder="Prueba la IA (ej: algo salado de $50)..." 
                 style="flex-grow:1; padding:12px; border-radius:8px; border:1px solid var(--border); background:var(--bg-primary); color:white;">
          <button onclick="adminController.testIA()" style="background:var(--accent); border:none; color:white; padding:0 20px; border-radius:8px; cursor:pointer;">
            <i class="fa-solid fa-magnifying-glass"></i>
          </button>
        </div>
        <div id="ia-test-results" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(200px, 1fr)); gap:10px;"></div>
      </div>

      <div class="table-section">
        <h2 style="margin-bottom:15px; font-weight:800;">Monitor de Pedidos</h2>
        <div class="tc-table-container">
          <table>
            <thead>
              <tr><th>Orden</th><th>Detalle</th><th>Hora</th><th>Acción</th></tr>
            </thead>
            <tbody id="kitchen-body"></tbody>
          </table>
        </div>
      </div>
    `;

    await this.loadKitchenOrders();
  },

  /* ==========================================
     LÓGICA IA (A_C)
     ========================================== */
  async handleIATask(type) {
    try {
      const res =
        type === "train"
          ? await apiService.ia.train()
          : await apiService.ia.reset();
      toast.success(res.message || "Operación IA exitosa");
    } catch (e) {
      toast.error("Error al procesar IA");
    }
  },

  async testIA() {
    const query = document.getElementById("ia-admin-query").value;
    const resultContainer = document.getElementById("ia-test-results");
    if (!query) return;

    resultContainer.innerHTML =
      '<p style="font-size:12px; opacity:0.6;">Consultando...</p>';
    try {
      const data = await apiService.ia.ask(query);
      const sugerencias = data.sugerencias || [];

      if (sugerencias.length === 0) {
        resultContainer.innerHTML =
          '<p style="font-size:12px; color:var(--error);">No hay resultados.</p>';
        return;
      }

      resultContainer.innerHTML = sugerencias
        .map(
          (item) => `
        <div style="background:var(--bg-primary); padding:10px; border-radius:8px; border:1px solid var(--border); display:flex; align-items:center; gap:10px;">
          <img src="${item.imagenUrl || "https://via.placeholder.com/40"}" style="width:40px; height:40px; border-radius:6px; object-fit:cover;">
          <div>
            <p style="margin:0; font-size:13px; font-weight:700;">${item.nombre_producto}</p>
            <p style="margin:0; font-size:11px; color:var(--accent);">$${item.precio}</p>
          </div>
        </div>
      `,
        )
        .join("");
    } catch (e) {
      toast.error("Error en test de IA");
    }
  },

  /* ==========================================
     LÓGICA PEDIDOS (A_C)
     ========================================== */
  async loadKitchenOrders() {
    const tbody = document.getElementById("kitchen-body");
    try {
      const orders = await apiService.orders.getKitchen();
      if (!orders.length) {
        tbody.innerHTML =
          '<tr><td colspan="4" style="text-align:center; padding:20px;">Sin pedidos activos</td></tr>';
        return;
      }
      tbody.innerHTML = orders
        .map(
          (o) => `
        <tr>
          <td style="font-weight:700;">#${o._id.slice(-4).toUpperCase()}</td>
          <td>${o.items.map((i) => `${i.cantidad}x ${i.nombre}`).join(", ")}</td>
          <td>${new Date(o.fecha).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</td>
          <td><button class="btn-action" onclick="adminController.completeOrder('${o._id}')">Listo</button></td>
        </tr>
      `,
        )
        .join("");
    } catch (e) {
      tbody.innerHTML = '<tr><td colspan="4">Error de conexión</td></tr>';
    }
  },

  async completeOrder(id) {
    try {
      await apiService.orders.markAsReady(id);
      toast.success("Pedido listo");
      await this.loadKitchenOrders();
    } catch (e) {
      toast.error("Error al actualizar");
    }
  },

  /* ==========================================
     VISTA A: MAESTRO (MARKETPLACE + COMUNIDAD)
     ========================================== */
  async renderMasterInterface(parent) {
    parent.innerHTML = `
      <section class="stats-grid" style="margin-bottom:30px;">
        <div class="stat-card">
          <span style="color:var(--text-secondary); font-size:13px;">Comunidad</span>
          <p id="stat-users" style="font-size:32px; font-weight:900; margin:5px 0;">--</p>
        </div>
      </section>

      <div class="table-section">
        <h2 style="margin-bottom:15px; font-weight:800;">Aprobaciones Market</h2>
        <div class="tc-table-container">
          <table>
            <thead>
              <tr><th>Producto</th><th>Vendedor</th><th>Precio</th><th>Acción</th></tr>
            </thead>
            <tbody id="pending-body"></tbody>
          </table>
        </div>
      </div>
    `;
    await this.loadMasterData();
  },

  async loadMasterData() {
    try {
      const [stats, pending] = await Promise.all([
        apiService.admin.getStats(),
        apiService.market.getPending(),
      ]);
      document.getElementById("stat-users").textContent =
        stats.usuariosTotal || 0;
      const tbody = document.getElementById("pending-body");
      if (!pending.length) {
        tbody.innerHTML =
          '<tr><td colspan="4" style="text-align:center;">Nada pendiente</td></tr>';
        return;
      }
      tbody.innerHTML = pending
        .map(
          (item) => `
        <tr>
          <td>${item.titulo}</td>
          <td>${item.nombreVendedor}</td>
          <td>$${item.precio}</td>
          <td><button class="btn-verify" onclick="adminController.verifyItem('${item._id}')">Aprobar</button></td>
        </tr>
      `,
        )
        .join("");
    } catch (e) {
      console.error(e);
    }
  },

  async verifyItem(id) {
    try {
      await apiService.market.moderate(id, { estatus: "activo" });
      toast.success("Producto aprobado");
      await this.loadMasterData();
    } catch (e) {
      toast.error("Error al moderar");
    }
  },
};

window.adminController = adminController;
