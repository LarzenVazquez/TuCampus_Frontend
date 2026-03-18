import { apiService } from "./services/apiservices.js";
import { initSidebar } from "./js/components.js"; // <--- Nueva importación

/* Manejo de sesión y protección de rutas al cargar el DOM */
document.addEventListener("DOMContentLoaded", async () => {
  // 1. Inyectar el Sidebar (solo si el contenedor existe en el HTML)
  initSidebar();

  const token = localStorage.getItem("token");
  let user = JSON.parse(localStorage.getItem("user"));
  const path = window.location.pathname;

  /* Redirección automática si el usuario ya está autenticado */
  const isAuthPage =
    path.includes("login.html") ||
    path.includes("register.html") ||
    path === "/" ||
    path === "/index.html";

  if (token && user && isAuthPage) {
    window.location.href =
      user.rol === "admin" ? "/admin/index.html" : "/store/index.html";
    return;
  }

  /* Si estamos en una página privada y hay token, refrescar datos del servidor */
  if (token && !isAuthPage) {
    try {
      const { data: freshUser } = await apiService.auth.getProfile();
      localStorage.setItem("user", JSON.stringify(freshUser));
      user = freshUser;
    } catch (error) {
      console.error("Error al refrescar perfil:", error);
      // Opcional: si el token expira, limpiar y mandar al login
      // localStorage.clear();
      // window.location.href = "/login.html";
    }
  }

  /* Inyección de datos del usuario en la interfaz */
  if (user) {
    // Para el panel de administración (index.html de admin)
    const adminNameEl = document.getElementById("admin-name");
    const welcomeTitleEl = document.getElementById("welcome-title");

    if (adminNameEl) adminNameEl.textContent = user.nombre;
    if (welcomeTitleEl) {
      welcomeTitleEl.textContent = `Bienvenido, ${user.nombre.split(" ")[0]}`;
    }

    // Para la vista de perfil
    const nameEl = document.querySelector(".perfil-sidebar h2");
    const emailEl = document.querySelector(".perfil-sidebar p");
    const avatar = document.getElementById("user-avatar-container");

    if (nameEl) nameEl.textContent = user.nombre;
    if (emailEl) emailEl.textContent = user.email || "";

    if (avatar && user.fotoUrl) {
      avatar.innerHTML = `<img src="${user.fotoUrl}" style="width:100%; height:100%; border-radius:50%; object-fit:cover;">`;
    }
  }

  // Cargar catálogo si el contenedor existe
  if (document.getElementById("catalogo-productos")) {
    cargarCatalogo();
  }
});

/* --- LÓGICA DE AUTENTICACIÓN (LOGIN/REGISTRO) --- */

const loginForm = document.getElementById("login-form");
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector("button");
    const originalText = btn.innerHTML;

    const email = e.target[0].value;
    const password = e.target[1].value;

    try {
      btn.innerHTML =
        '<i class="fa-solid fa-spinner fa-spin"></i> Validando...';
      btn.disabled = true;

      const { data } = await apiService.auth.login(email, password);

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      alert("Login exitoso");
      window.location.href =
        data.user.rol === "admin" ? "/admin/index.html" : "/store/index.html";
    } catch (error) {
      alert(error.response?.data?.message || "Acceso denegado");
      btn.innerHTML = originalText;
      btn.disabled = false;
    }
  });
}

const registerForm = document.getElementById("register-form");
if (registerForm) {
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector("button");
    const originalText = btn.innerHTML;

    const nombre = e.target[0].value;
    const email = e.target[1].value;
    const password = document.getElementById("password").value;
    const confirm = document.getElementById("confirm-password").value;

    if (password !== confirm) return alert("Las contraseñas no coinciden");

    try {
      btn.innerHTML =
        '<i class="fa-solid fa-spinner fa-spin"></i> Procesando...';
      btn.disabled = true;

      await apiService.auth.register({
        nombre,
        email,
        password,
        matricula: email.split("@")[0],
      });

      alert("Registro completado con éxito");
      window.location.href = "/login.html";
    } catch (error) {
      alert(error.response?.data?.message || "Error al crear cuenta");
      btn.innerHTML = originalText;
      btn.disabled = false;
    }
  });
}

/* --- FUNCIONES GLOBALES (Asignadas a window para HTML) --- */

window.handleLogout = async () => {
  if (confirm("¿Seguro que desea cerrar sesión?")) {
    try {
      await apiService.auth.logout();
    } catch (e) {
      console.log("Error en logout server-side");
    }

    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/index.html";
  }
};

window.subirFoto = async () => {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";

  input.onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const avatar = document.getElementById("user-avatar-container");
    const originalContent = avatar.innerHTML;

    try {
      avatar.innerHTML = '<i class="fa-solid fa-sync fa-spin"></i>';
      const res = await apiService.auth.uploadIdentityFile(file);

      avatar.innerHTML = `<img src="${res.url}" style="width:100%; height:100%; border-radius:50%; object-fit:cover;">`;

      const user = JSON.parse(localStorage.getItem("user"));
      if (user) {
        user.fotoUrl = res.url;
        localStorage.setItem("user", JSON.stringify(user));
      }
      alert("Imagen actualizada");
    } catch (err) {
      alert("Error al subir el archivo");
      avatar.innerHTML = originalContent;
    }
  };
  input.click();
};

/* --- CARGA DE PRODUCTOS --- */
const cargarCatalogo = async () => {
  const contenedor = document.getElementById("catalogo-productos");
  if (!contenedor) return;

  try {
    contenedor.innerHTML =
      '<p style="text-align:center; width:100%; color: var(--text-secondary);">Cargando menú...</p>';
    const productos = await apiService.products.getAll();
    contenedor.innerHTML = "";

    if (!productos || productos.length === 0) {
      contenedor.innerHTML =
        '<p style="text-align:center; width:100%;">No hay platillos disponibles 🥺</p>';
      return;
    }

    productos.forEach((producto) => {
      const tarjetaHTML = `
        <article class="menu-card">
          <div class="menu-img-placeholder">
            ${
              producto.imagenUrl
                ? `<img src="${producto.imagenUrl}" style="width:100%; height:100%; border-radius:16px; object-fit:cover;">`
                : `<i class="fa-solid fa-utensils"></i>`
            }
          </div>
          <div class="menu-info">
            <h3 class="item-name">${producto.nombre}</h3>
            <p class="item-desc" style="font-size: 12px;">${producto.descripcion || "Cafetería TuCampus"}</p>
            <div class="card-footer">
              <span class="item-price">$${Number(producto.precio).toFixed(2)}</span>
              <button class="add-btn-small" onclick="alert('Agregado: ${producto.nombre}')">
                <i class="fa-solid fa-plus"></i>
              </button>
            </div>
          </div>
        </article>
      `;
      contenedor.innerHTML += tarjetaHTML;
    });
  } catch (error) {
    console.error("Error al cargar los productos:", error);
    contenedor.innerHTML =
      '<p style="color: #ef4444; text-align:center;">Error al conectar con la base de datos.</p>';
  }
};
