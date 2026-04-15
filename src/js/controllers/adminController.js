import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../../js/sessionManager.js";
import { toast } from "../toast.js";

export const adminController = {
  async init() {
    const user = sessionManager.getUser();
    if (!user) return;
    const rol = String(user.rol).trim();

    // 1. Limpieza total de basura (Stats innecesarios)
    this.cleanupUI();

    // 2. Carga operativa por Rol
    try {
      if (rol === "A") {
        await this.loadMasterView();
      } else if (rol === "A_C") {
        await this.loadKitchenAIView();
      }
    } catch (error) {
      console.error("Error crítico en AdminController:", error);
      toast.error("Error al conectar con los servicios de administración");
    }
  },

  cleanupUI() {
    // Adiós a los cuadros de "Ventas Totales", "Pedidos Hoy", etc.
    const statsGrid = document.querySelector(".stats-grid");
    if (statsGrid) statsGrid.remove();
  },

  // --- VISTA PARA ADMIN MAESTRO ("A") ---
  async loadMasterView() {
    const tableTitle = document.getElementById("table-title");
    const tbody = document.querySelector("#kitchen-table tbody");
    const thead = document.querySelector("#kitchen-table thead tr");

    if (tableTitle)
      tableTitle.textContent = "Control Maestro: Usuarios y Marketplace";

    // Encabezados para objetos de administración
    if (thead) {
      thead.innerHTML = `
        <th>Origen</th>
        <th>Descripción / Item</th>
        <th>Estado / Dueño</th>
        <th>Dato Extra</th>
        <th>Acciones</th>
      `;
    }

    try {
      // Objeto 1: Fila de Usuarios Activos (Estadística de fila única)
      const stats = await apiService.admin.getStats();
      let html = `
        <tr style="background: rgba(99, 102, 241, 0.05)">
          <td><b style="color:var(--accent)">SISTEMA</b></td>
          <td>Total de usuarios registrados</td>
          <td><span class="badge">ACTIVOS</span></td>
          <td style="font-weight:900">${stats.usuariosTotal || 0} Users</td>
          <td><i class="fa-solid fa-users-gear"></i></td>
        </tr>
      `;

      // Objeto 2: Filas del Marketplace (GET /market/all)
      const marketItems = await apiService.market.getAll();
      html += marketItems
        .map(
          (item) => `
        <tr>
          <td><b style="color:var(--success)">MARKET</b></td>
          <td>${item.titulo}</td>
          <td>${item.vendedorNombre || "Vendedor"}</td>
          <td>$${Number(item.precio).toFixed(2)}</td>
          <td>
            <button class="action-ready-btn" onclick="adminController.moderateMarket('${item._id}')">
              <i class="fa-solid fa-shield-halved"></i> Moderar
            </button>
          </td>
        </tr>
      `,
        )
        .join("");

      tbody.innerHTML = html;
    } catch (e) {
      tbody.innerHTML =
        "<tr><td colspan='5'>Error cargando datos maestros</td></tr>";
    }
  },

  // --- VISTA PARA COCINERO ("A_C") ---
  async loadKitchenAIView() {
    const tableTitle = document.getElementById("table-title");
    const tbody = document.querySelector("#kitchen-table tbody");
    const thead = document.querySelector("#kitchen-table thead tr");

    if (tableTitle) tableTitle.textContent = "Inventario y Gestión de IA";

    if (thead) {
      thead.innerHTML = `
        <th>ID</th>
        <th>Producto</th>
        <th>Categoría</th>
        <th>Stock</th>
        <th>Precio</th>
        <th>Live AI</th>
      `;
    }

    try {
      // 1. Panel de Control de IA (Los botones de Reiniciar y Entrenar)
      let html = `
        <tr style="background: var(--elevated); border-bottom: 2px solid var(--accent)">
          <td colspan="3">
            <i class="fa-solid fa-brain" style="color:var(--accent)"></i> 
            <b>Estado del Motor:</b> <span id="ia-status" style="color:var(--success)">KOI Online</span>
          </td>
          <td colspan="3" style="text-align: right;">
            <button class="action-ready-btn" onclick="adminController.controlIA('reiniciar')" style="background:#ef4444; margin-right:8px">
              <i class="fa-solid fa-rotate"></i> Reiniciar IA
            </button>
            <button class="action-ready-btn" onclick="adminController.controlIA('entrenar')">
              <i class="fa-solid fa-graduation-cap"></i> Entrenar IA
            </button>
          </td>
        </tr>
      `;

      // 2. Productos (El GET de productos para el cocinero)
      const products = await apiService.menu.getAll();
      html += products
        .map(
          (p) => `
        <tr>
          <td>#${p._id.slice(-4)}</td>
          <td style="font-weight:700">${p.nombre}</td>
          <td>${p.categoria}</td>
          <td><b class="qty">${p.stock || 0}</b></td>
          <td>$${Number(p.precio).toFixed(2)}</td>
          <td>
            <button class="action-ready-btn" style="background:var(--text-primary)" onclick="adminController.viewIAFeed('${p._id}')">
              <i class="fa-solid fa-eye"></i> Feed IA
            </button>
          </td>
        </tr>
      `,
        )
        .join("");

      tbody.innerHTML = html;
    } catch (e) {
      tbody.innerHTML =
        "<tr><td colspan='6'>Error cargando productos/IA</td></tr>";
    }
  },

  // --- FUNCIONES DE ACCIÓN ---

  async controlIA(tipo) {
    // Aquí disparamos la acción al backend de IA
    const confirmacion = confirm(`¿Ejecutar ${tipo} en el servidor de IA?`);
    if (!confirmacion) return;

    try {
      // Usamos el endpoint de moderación/control que suele estar en admin
      await apiService.admin.moderate(tipo, { service: "ia_koi" });
      toast.success(`Servicio IA: ${tipo} completado`);
    } catch (e) {
      toast.error("Error al comunicar con el motor de IA");
    }
  },

  moderateMarket(id) {
    console.log("Moderando item marketplace:", id);
    toast.info("Cargando detalles del post...");
  },

  viewIAFeed(id) {
    // Esto es lo que vería el cocinero "en vivo" sobre lo que la IA muestra
    toast.info(`Abriendo visualización IA para producto ID: ${id}`);
  },
};

window.adminController = adminController;
