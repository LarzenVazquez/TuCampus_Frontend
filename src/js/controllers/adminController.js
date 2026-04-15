import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../../js/sessionManager.js";
import { toast } from "../toast.js";

export const adminController = {
  async init() {
    const user = sessionManager.getUser();
    if (!user) return;
    const rol = String(user.rol).trim();

    const container = document.getElementById("dynamic-content");
    if (!container) return;
    container.innerHTML = "";

    if (rol === "A_C") {
      await this.renderCafeteriaPanel(container);
    } else if (rol === "A") {
      await this.renderMarketPanel(container);
    }
  },

  /* ============================================================
     PANEL A_C: ADMINISTRACIÓN DE CAFETERÍA & IA
     ============================================================ */
  async renderCafeteriaPanel(parent) {
    parent.innerHTML = `
      <div class="admin-header-actions" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:30px;">
        <div>
          <h1 style="margin:0; font-weight:900;">Panel Cafetería</h1>
          <p style="color:var(--text-secondary); margin:0;">Control de IA y Tendencias</p>
        </div>
        <div style="display:flex; gap:12px;">
          <button class="btn-primary" onclick="adminController.runAction('train')" style="background:#10b981; color:white; border:none; padding:10px 20px; border-radius:8px; cursor:pointer; font-weight:700;">
            <i class="fa-solid fa-brain"></i> ENTRENAR IA
          </button>
          <button class="btn-secondary" onclick="adminController.runAction('reset')" style="background:#ef4444; color:white; border:none; padding:10px 20px; border-radius:8px; cursor:pointer; font-weight:700;">
            <i class="fa-solid fa-trash-can"></i> RESETEAR IA
          </button>
        </div>
      </div>

      <div class="ia-section" style="margin-bottom:40px;">
        <h3 style="margin-bottom:20px; font-weight:800; display:flex; align-items:center; gap:10px;">
          <i class="fa-solid fa-fire" style="color:#f59e0b"></i> Tendencias de la Hora (Live)
        </h3>
        <div id="trends-container" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(280px, 1fr)); gap:15px;">
           <p style="opacity:0.5;">Cargando tendencias...</p>
        </div>
      </div>

      <div class="inventory-section">
        <h3 style="margin-bottom:20px; font-weight:800;">Catálogo de Cafetería</h3>
        <div class="tc-table-container">
          <table>
            <thead>
              <tr><th>Producto</th><th>Categoría</th><th>Precio</th><th>Stock</th></tr>
            </thead>
            <tbody id="cafe-items-body"></tbody>
          </table>
        </div>
      </div>
    `;

    await this.loadTrends();
    await this.loadCafeItems();
  },

  async loadTrends() {
    const container = document.getElementById("trends-container");
    try {
      // Cambio: apiService.ia.getResults según tu archivo de servicios
      const data = await apiService.ia.getResults();
      const sugerencias = data.sugerencias || [];

      if (sugerencias.length === 0) {
        container.innerHTML =
          '<p style="opacity:0.5;">Sin tendencias. Entrena la IA para empezar.</p>';
        return;
      }

      container.innerHTML = sugerencias
        .map(
          (item) => `
        <div class="trend-card" style="background:var(--surface); padding:15px; border-radius:12px; border:1px solid var(--border); display:flex; align-items:center; gap:15px;">
          <div style="background:var(--accent); color:white; width:35px; height:35px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-weight:900; font-size:12px;">
            ${Math.round((item.score_relevancia || 0) * 100)}%
          </div>
          <div>
            <h4 style="margin:0; font-size:14px;">${item.nombre_producto}</h4>
            <p style="margin:0; font-size:12px; color:var(--accent); font-weight:700;">$${item.precio}</p>
          </div>
        </div>
      `,
        )
        .join("");
    } catch (e) {
      container.innerHTML =
        "<p style='color:var(--error)'>Error al cargar tendencias.</p>";
    }
  },

  async loadCafeItems() {
    const tbody = document.getElementById("cafe-items-body");
    try {
      // Cambio: apiService.products.getAll (así lo definiste en apiservices.js)
      const items = await apiService.products.getAll();
      tbody.innerHTML = items
        .map(
          (i) => `
        <tr>
          <td style="font-weight:700;">${i.nombre}</td>
          <td><span style="font-size:11px; background:var(--bg-primary); padding:4px 8px; border-radius:4px;">${i.categoria}</span></td>
          <td style="color:var(--accent); font-weight:800;">$${i.precio}</td>
          <td>${i.stock} un.</td>
        </tr>
      `,
        )
        .join("");
    } catch (e) {
      tbody.innerHTML =
        "<tr><td colspan='4'>Error al cargar catálogo.</td></tr>";
    }
  },

  /* ============================================================
     PANEL A: ADMINISTRACIÓN MAESTRA (MARKETPLACE)
     ============================================================ */
  async renderMarketPanel(parent) {
    parent.innerHTML = `
      <div style="margin-bottom:30px;">
        <h1 style="margin:0; font-weight:900;">Dashboard Maestro</h1>
        <p style="color:var(--text-secondary); margin:0;">Moderación de Marketplace</p>
      </div>

      <div class="stats-grid" style="display:grid; grid-template-columns:1fr 1fr; gap:20px; margin-bottom:40px;">
        <div class="stat-card" style="background:var(--surface); padding:20px; border-radius:15px; border:1px solid var(--border);">
          <span style="font-size:12px; color:var(--text-secondary); font-weight:700;">PRODUCTOS ACTIVOS</span>
          <p id="market-active-count" style="font-size:35px; font-weight:900; margin:10px 0; color:var(--success)">--</p>
        </div>
        <div class="stat-card" style="background:var(--surface); padding:20px; border-radius:15px; border:1px solid var(--border);">
          <span style="font-size:12px; color:var(--text-secondary); font-weight:700;">POR REVISAR</span>
          <p id="market-pending-count" style="font-size:35px; font-weight:900; margin:10px 0; color:#f59e0b">--</p>
        </div>
      </div>

      <div class="pending-section">
        <h3 style="margin-bottom:20px; font-weight:800;">Cola de Moderación</h3>
        <div class="tc-table-container">
          <table>
            <thead>
              <tr><th>Producto</th><th>Vendedor</th><th>Precio</th><th>Acción</th></tr>
            </thead>
            <tbody id="market-pending-body"></tbody>
          </table>
        </div>
      </div>
    `;

    await this.loadMarketData();
  },

  async loadMarketData() {
    try {
      // Uso correcto de los métodos del apiService corregido
      const stats = await apiService.market.getStats();
      const pending = await apiService.market.getPending();

      document.getElementById("market-active-count").textContent =
        stats.activos || 0;
      document.getElementById("market-pending-count").textContent =
        stats.pendientes || 0;

      const tbody = document.getElementById("market-pending-body");
      if (!pending || pending.length === 0) {
        tbody.innerHTML =
          '<tr><td colspan="4" style="text-align:center; padding:30px; opacity:0.5;">No hay productos pendientes</td></tr>';
        return;
      }

      tbody.innerHTML = pending
        .map(
          (p) => `
        <tr>
          <td><div style="font-weight:700;">${p.titulo}</div><small style="opacity:0.6;">${p.categoria}</small></td>
          <td>${p.vendedor?.nombre || "Estudiante"}</td>
          <td style="font-weight:800; color:var(--accent);">$${p.precio}</td>
          <td>
            <button onclick="adminController.approveItem('${p._id}')" style="background:var(--success); color:white; border:none; padding:6px 12px; border-radius:6px; cursor:pointer;">
              Aprobar
            </button>
          </td>
        </tr>
      `,
        )
        .join("");
    } catch (e) {
      console.error("Error cargando Marketplace", e);
    }
  },

  /* ============================================================
     ACCIONES GLOBALES
     ============================================================ */
  async runAction(type) {
    try {
      const res =
        type === "train"
          ? await apiService.ia.train()
          : await apiService.ia.reset();
      toast.success(res.message || "Operación realizada");
      await this.loadTrends();
    } catch (e) {
      toast.error("Error en servidor");
    }
  },

  async approveItem(id) {
    try {
      // Sincronizado con apiService.market.moderate(id, estatus, motivo)
      await apiService.market.moderate(id, "activo");
      toast.success("Producto activado");
      await this.loadMarketData();
    } catch (e) {
      toast.error("Error al moderar producto");
    }
  },
};

// Exponer al objeto global para que funcionen los onclick del HTML dinámico
window.adminController = adminController;
