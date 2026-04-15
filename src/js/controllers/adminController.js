import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../../js/sessionManager.js";
import { toast } from "../toast.js";

export const adminController = {
  async init() {
    const user = sessionManager.getUser();
    if (!user) return;
    const rol = user.rol.trim();

    // Limpieza inicial: quitamos el grid de stats que no quieres
    const statsContainer = document.querySelector(".stats-grid");
    if (statsContainer) statsContainer.remove();

    try {
      if (rol === "A") {
        await this.loadAdminMasterView();
      } else if (rol === "A_C") {
        await this.loadKitchenAIView();
      }
    } catch (error) {
      console.error("Error cargando el panel:", error);
    }
  },

  // --- ROL A: ADMIN MAESTRO (Usuarios totales y Marketplace) ---
  async loadAdminMasterView() {
    const tableTitle = document.getElementById("table-title");
    const tbody = document.querySelector("#kitchen-table tbody");
    const thead = document.querySelector("#kitchen-table thead tr");

    if (tableTitle)
      tableTitle.textContent = "Control de Usuarios y Marketplace";

    // Ajustamos cabeceras para los objetos de este rol
    if (thead) {
      thead.innerHTML = `
        <th>Tipo</th>
        <th>Descripción / Título</th>
        <th>Estado / Vendedor</th>
        <th>Dato</th>
        <th>Acción</th>
      `;
    }

    try {
      // 1. Fila de Estadística Real: Usuarios Activos
      const stats = await apiService.admin.getStats();
      let html = `
        <tr style="background: rgba(99, 102, 241, 0.05)">
          <td><b style="color:var(--accent)">SISTEMA</b></td>
          <td>Total de usuarios registrados en la plataforma</td>
          <td><span class="badge">GLOBAL</span></td>
          <td style="font-weight:900; font-size:1.2rem;">${stats.usuariosTotal || 0}</td>
          <td><i class="fa-solid fa-users"></i></td>
        </tr>
      `;

      // 2. Filas de Objetos: Posts de Marketplace
      const marketItems = await apiService.market.getAll();
      html += marketItems
        .map(
          (item) => `
        <tr>
          <td><b style="color:var(--success)">MARKET</b></td>
          <td>${item.titulo}</td>
          <td>${item.vendedorNombre || "Usuario"}</td>
          <td>$${item.precio}</td>
          <td>
            <button class="action-ready-btn" onclick="adminController.moderate('${item._id}')">
              <i class="fa-solid fa-eye"></i> Revisar
            </button>
          </td>
        </tr>
      `,
        )
        .join("");

      tbody.innerHTML = html;
    } catch (e) {
      tbody.innerHTML =
        "<tr><td colspan='5'>Error al cargar objetos de administración</td></tr>";
    }
  },

  // --- ROL A_C: COCINERO (Productos, Control IA y Live Feed) ---
  async loadKitchenAIView() {
    const tableTitle = document.getElementById("table-title");
    const tbody = document.querySelector("#kitchen-table tbody");
    const thead = document.querySelector("#kitchen-table thead tr");

    if (tableTitle) tableTitle.textContent = "Inventario y Control de IA";

    if (thead) {
      thead.innerHTML = `
        <th>ID</th>
        <th>Producto</th>
        <th>Categoría</th>
        <th>Stock</th>
        <th>Precio</th>
        <th>IA Feed</th>
      `;
    }

    try {
      // 1. Fila de Control de IA (Botones Reiniciar y Entrenar)
      let html = `
        <tr style="background: var(--elevated); border-bottom: 2px solid var(--accent)">
          <td colspan="3"><b>ESTADO IA:</b> <span id="ia-status" style="color:var(--success)">ANALIZANDO EN VIVO</span></td>
          <td colspan="3" style="text-align: right;">
            <button class="action-ready-btn" onclick="adminController.handleIA('reiniciar')" style="background:#ef4444; margin-right:8px">
              <i class="fa-solid fa-power-off"></i> Reiniciar IA
            </button>
            <button class="action-ready-btn" onclick="adminController.handleIA('entrenar')">
              <i class="fa-solid fa-brain"></i> Entrenar IA
            </button>
          </td>
        </tr>
      `;

      // 2. Fila de Objetos: Productos (GET)
      const products = await apiService.menu.getAll();
      html += products
        .map(
          (p) => `
        <tr>
          <td>#${p._id.slice(-4)}</td>
          <td style="font-weight:700">${p.nombre}</td>
          <td>${p.categoria}</td>
          <td><b class="qty">${p.stock || 0}</b></td>
          <td>$${p.precio}</td>
          <td>
            <button class="action-ready-btn" style="background:var(--text-primary)" onclick="adminController.viewLiveFeed('${p._id}')">
              <i class="fa-solid fa-video"></i> Ver Feed
            </button>
          </td>
        </tr>
      `,
        )
        .join("");

      tbody.innerHTML = html;
    } catch (e) {
      tbody.innerHTML =
        "<tr><td colspan='6'>Error al cargar productos o servicios de IA</td></tr>";
    }
  },

  // --- ACCIONES ESPECÍFICAS ---
  async handleIA(accion) {
    if (!confirm(`¿Seguro que quieres ${accion} el motor de IA?`)) return;
    try {
      // Aquí asumo que tienes el endpoint en apiService.ia (si no, hay que agregarlo)
      await apiService.ia.control(accion);
      toast.success(`IA: ${accion} ejecutado correctamente`);
    } catch (e) {
      toast.error(`Error al intentar ${accion} la IA`);
    }
  },

  moderate(id) {
    console.log("Moderando post:", id);
    toast.info("Abriendo panel de moderación...");
  },

  viewLiveFeed(id) {
    console.log("Mostrando analítica IA para producto:", id);
    toast.info("Conectando con cámara de IA...");
  },
};

window.adminController = adminController;
