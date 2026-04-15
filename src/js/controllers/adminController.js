import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../../js/sessionManager.js";
import { toast } from "../toast.js";

export const adminController = {
  async init() {
    const user = sessionManager.getUser();
    if (!user) return;
    const rol = user.rol.trim();

    // 1. Limpiamos la pantalla de lo que no sirve (stats de dinero, etc)
    this.prepareDashboard(rol);

    // 2. Carga de datos por rol
    try {
      if (rol === "A") {
        await this.loadMasterObjects();
      } else if (rol === "A_C") {
        await this.loadKitchenAIControl();
      }
    } catch (error) {
      console.error("Error en la carga:", error);
    }
  },

  prepareDashboard(rol) {
    const statsContainer = document.getElementById("admin-stats-container");
    const tableTitle = document.getElementById("table-title");

    // Eliminamos el grid de stats viejo si existe
    if (statsContainer) statsContainer.innerHTML = "";

    if (rol === "A") {
      tableTitle.textContent = "Control de Usuarios y Marketplace";
    } else {
      tableTitle.textContent = "Control de Inventario e IA";
    }
  },

  // --- VISTA PARA ADMIN MAESTRO ("A") ---
  async loadMasterObjects() {
    const tbody = document.querySelector("#kitchen-table tbody"); // Reutilizamos la tabla
    if (!tbody) return;

    try {
      // 1. Conseguimos usuarios y posts del market
      const stats = await apiService.admin.getStats(); // De aquí sacamos el total de usuarios
      const marketItems = await apiService.market.getAll();

      // Renderizamos una fila para el total de usuarios y luego los posts
      let html = `
        <tr style="background: rgba(99, 102, 241, 0.1)">
          <td><b>SISTEMA</b></td>
          <td><b>Usuarios Activos en la plataforma</b></td>
          <td><span class="badge">${stats.usuariosTotal || 0} Usuarios</span></td>
          <td>--</td>
          <td>--</td>
          <td><i class="fa-solid fa-users"></i></td>
        </tr>
      `;

      // Sumamos los objetos del marketplace
      html += marketItems
        .map(
          (item) => `
        <tr>
          <td>MARKET</td>
          <td>${item.titulo}</td>
          <td><span class="badge">ACTIVO</span></td>
          <td>${item.vendedorNombre || "Usuario"}</td>
          <td>$${item.precio}</td>
          <td><button class="tc-btn-main" onclick="adminController.moderatePost('${item._id}')">Revisar</button></td>
        </tr>
      `,
        )
        .join("");

      tbody.innerHTML = html;
    } catch (e) {
      tbody.innerHTML =
        "<tr><td colspan='6'>Error cargando objetos maestros</td></tr>";
    }
  },

  // --- VISTA PARA COCINERO ("A_C") ---
  async loadKitchenAIControl() {
    const tbody = document.querySelector("#kitchen-table tbody");
    if (!tbody) return;

    try {
      // 1. Ver productos (el GET que pediste)
      const products = await apiService.menu.getAll(); // O el endpoint que tengas para productos

      // 2. Header de control IA (Botones de Reiniciar y Entrenar)
      let html = `
        <tr style="background: var(--elevated)">
          <td colspan="2"><b>SISTEMA IA:</b> <span id="ia-status">En vivo...</span></td>
          <td colspan="4" style="text-align: right;">
            <button class="action-ready-btn" onclick="adminController.handleIA('reiniciar')" style="background: #ef4444; margin-right: 10px;">Reiniciar IA</button>
            <button class="action-ready-btn" onclick="adminController.handleIA('entrenar')">Entrenar IA</button>
          </td>
        </tr>
      `;

      // 3. Fila de productos
      html += products
        .map(
          (p) => `
        <tr>
          <td>#${p._id.slice(-4)}</td>
          <td>${p.nombre}</td>
          <td>${p.categoria}</td>
          <td><span class="qty">${p.stock || 0} disp.</span></td>
          <td>$${p.precio}</td>
          <td><button onclick="console.log('ver live feed')">Live Feed</button></td>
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

  // --- ACCIONES IA ---
  async handleIA(accion) {
    try {
      // await apiService.ia.control(accion);
      toast.success(`Acción IA: ${accion} iniciada`);
    } catch (e) {
      toast.error("Error al conectar con el servidor de IA");
    }
  },
};

window.adminController = adminController;
