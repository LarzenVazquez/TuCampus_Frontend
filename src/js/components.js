import { sessionManager } from "./sessionManager.js";
import { confirmDialog } from "./confirmDialog.js";

window.handleLogout = async () => {
  const ok = await confirmDialog({
    title: "Cerrar sesión",
    message: "¿Seguro que quieres cerrar sesión?",
    confirmText: "Cerrar sesión",
    danger: true,
  });
  if (ok) {
    await sessionManager.logout();
  }
};

export function initSidebar() {
  const sidebar = document.getElementById("admin-sidebar");
  if (!sidebar) return;

  sidebar.innerHTML = `
        <div class="logo-txt" style="margin-bottom: 40px; padding: 0 18px;">
          TuCampus <span style="color: var(--text-primary); font-size: 14px; opacity: 0.5;">Admin</span>
        </div>
        
        <nav style="flex: 1">
          <a href="/admin/index.html" class="admin-nav-link" data-link>
            <i class="fa-solid fa-chart-line"></i> Dashboard
          </a>
          <a href="/admin/productos.html" class="admin-nav-link" data-link>
            <i class="fa-solid fa-utensils"></i> Productos
          </a>
          <a href="/admin/pedidos.html" class="admin-nav-link" data-link>
            <i class="fa-solid fa-clipboard-list"></i> Pedidos
          </a>
          <a href="/admin/usuarios.html" class="admin-nav-link" data-link>
            <i class="fa-solid fa-users"></i> Usuarios
          </a>
        </nav>

        <div class="sidebar-footer" style="padding: 20px 0; border-top: 1px solid var(--border)">
          <button onclick="window.toggleTheme()" class="tc-btn-theme" style="margin-bottom: 10px; width: 100%">
            <i class="fa-solid fa-moon"></i> Cambiar Tema
          </button>
          <button onclick="window.handleLogout()" class="admin-nav-link logout-opt" style="color: #ff4d4d; background:none; border:none; width:100%; cursor:pointer; text-align:left;">
            <i class="fa-solid fa-right-from-bracket"></i> Cerrar Sesión
          </button>
        </div>
    `;

  const links = sidebar.querySelectorAll(".admin-nav-link");
  const currentPath = window.location.pathname;

  links.forEach((link) => {
    const linkPath = link.getAttribute("href");
    if (
      currentPath === linkPath ||
      (currentPath === "/admin/" && linkPath.includes("index.html"))
    ) {
      link.classList.add("active");
    }
  });
}
