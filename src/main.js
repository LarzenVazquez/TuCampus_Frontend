import { apiService } from "./services/apiservices.js";
import { initSidebar } from "./js/components.js"; 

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

    const cartNameEl = document.getElementById("user-name-cart");
    if (cartNameEl) cartNameEl.textContent = `Tu pedido, ${user.nombre.split(" ")[0]}`;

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

/* =========================================
   LÓGICA DEL CARRITO DE COMPRAS (PBI-004)
   ========================================= */

// 1. Función para inicializar o leer el carrito actual
const obtenerCarrito = () => {
  const carritoGuardado = localStorage.getItem("tuCampus_carrito");
  return carritoGuardado ? JSON.parse(carritoGuardado) : [];
};

// 2. Función global para agregar un producto (Se llama desde el HTML)
window.agregarAlCarrito = (id, nombre, precio, imagenUrl) => {
  const carrito = obtenerCarrito();
  
  // Revisamos si el platillo ya está en el carrito
  const productoExistente = carrito.find(item => item.id === id);

  if (productoExistente) {
    // Si ya existe, solo le sumamos 1 a la cantidad
    productoExistente.cantidad += 1;
    productoExistente.subtotal = productoExistente.cantidad * precio;
  } else {
    // Si es nuevo, lo empujamos a la mochila
    carrito.push({
      id: id,
      nombre: nombre,
      precio: Number(precio),
      cantidad: 1,
      subtotal: Number(precio),
      imagenUrl: imagenUrl || null,
      notas: "" 
    });
  }

  // Guardamos la mochila actualizada en el navegador
  localStorage.setItem("tuCampus_carrito", JSON.stringify(carrito));
  
  // Actualizamos la bolita roja del carrito en la interfaz
  actualizarContadorCarrito();
  
  alert(`¡${nombre} agregado a tu orden!`);
};

// 3. Función para actualizar el contador del menú inferior
const actualizarContadorCarrito = () => {
  const carrito = obtenerCarrito();
  const totalArticulos = carrito.reduce((acc, item) => acc + item.cantidad, 0);
  
  const badgeCarrito = document.getElementById("cart-badge");
  
  if (badgeCarrito) {
    badgeCarrito.textContent = totalArticulos;
    badgeCarrito.style.display = totalArticulos > 0 ? "flex" : "none";
  }
};

// 4. Función para dibujar los platillos en la pantalla de "Tu pedido"
window.renderizarCarrito = () => {
  const contenedor = document.getElementById("cart-items-container");
  const totalEl = document.getElementById("cart-total-price");
  const subtotalEl = document.getElementById("cart-subtotal-price");
  
  if (!contenedor || !totalEl) return; 
  
  const carrito = obtenerCarrito();
  contenedor.innerHTML = "";
  let totalCalculado = 0;

  if (carrito.length === 0) {
    contenedor.innerHTML = '<p style="text-align:center; padding: 20px; color: var(--text-secondary);">Tu carrito está vacío 🥺</p>';
    if (totalEl) totalEl.textContent = "$0.00";
    if (subtotalEl) subtotalEl.textContent = "$0.00";
    return;
  }

  // Recorremos la mochila y creamos el HTML interactivo
  carrito.forEach(producto => {
    totalCalculado += producto.subtotal;
    
    contenedor.innerHTML += `
      <div style="display: flex; justify-content: space-between; align-items: center; padding: 15px; background: var(--surface); margin-bottom: 10px; border-radius: 10px; border: 1px solid var(--border);">
        <div style="display: flex; gap: 15px; align-items: center;">
          <div style="width: 50px; height: 50px; border-radius: 8px; overflow: hidden; background: var(--elevated);">
             ${producto.imagenUrl ? `<img src="${producto.imagenUrl}" style="width:100%; height:100%; object-fit:cover;">` : `<i class="fa-solid fa-utensils"></i>`}
          </div>
          <div>
            <h4 style="margin: 0; font-size: 15px;">${producto.nombre}</h4>
            
            <div style="display: flex; align-items: center; gap: 10px; margin-top: 5px;">
              <button onclick="window.disminuirCantidad('${producto.id}')" style="background: var(--elevated); border: none; color: var(--text-primary); width: 25px; height: 25px; border-radius: 5px; cursor: pointer;">
                <i class="fa-solid fa-minus" style="font-size: 10px;"></i>
              </button>
              <span style="font-size: 13px; font-weight: 700;">${producto.cantidad}</span>
              <button onclick="window.aumentarCantidad('${producto.id}')" style="background: var(--elevated); border: none; color: var(--text-primary); width: 25px; height: 25px; border-radius: 5px; cursor: pointer;">
                <i class="fa-solid fa-plus" style="font-size: 10px;"></i>
              </button>
            </div>
          </div>
        </div>
        <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 5px;">
          <button onclick="window.eliminarDelCarrito('${producto.id}')" style="background: none; border: none; color: #ef4444; cursor: pointer; padding: 0;">
            <i class="fa-solid fa-trash" style="font-size: 14px;"></i>
          </button>
          <span style="font-weight: 900; color: var(--success); margin-top: 5px;">$${producto.subtotal.toFixed(2)}</span>
        </div>
      </div>
    `;
  });

  // Actualizamos los textos verdes
  if (totalEl) totalEl.textContent = `$${totalCalculado.toFixed(2)}`;
  if (subtotalEl) subtotalEl.textContent = `$${totalCalculado.toFixed(2)}`;
};

// 5. Función para borrar un artículo si el alumno se arrepiente
window.eliminarDelCarrito = (id) => {
  let carrito = obtenerCarrito();
  // Filtramos la mochila dejando todo MENOS el platillo que queremos borrar
  carrito = carrito.filter(item => item.id !== id);
  localStorage.setItem("tuCampus_carrito", JSON.stringify(carrito));
  
  // Refrescamos la pantalla y el contador
  renderizarCarrito();
  actualizarContadorCarrito();
};
// 6. Función para sumar 1 unidad desde el carrito
window.aumentarCantidad = (id) => {
  let carrito = obtenerCarrito();
  const producto = carrito.find(item => item.id === id);
  
  if (producto) {
    producto.cantidad += 1;
    producto.subtotal = producto.cantidad * producto.precio;
    localStorage.setItem("tuCampus_carrito", JSON.stringify(carrito));
    
    // Recargamos la UI para ver el nuevo precio y cantidad
    renderizarCarrito();
    actualizarContadorCarrito();
  }
};

// 7. Función para restar 1 unidad desde el carrito
window.disminuirCantidad = (id) => {
  let carrito = obtenerCarrito();
  const producto = carrito.find(item => item.id === id);
  
  if (producto) {
    if (producto.cantidad > 1) {
      producto.cantidad -= 1;
      producto.subtotal = producto.cantidad * producto.precio;
      localStorage.setItem("tuCampus_carrito", JSON.stringify(carrito));
      renderizarCarrito();
      actualizarContadorCarrito();
    } else {
      // Si el usuario le da "-" y ya solo tenía 1, lo eliminamos del carrito
      window.eliminarDelCarrito(id);
    }
  }
};

// 8. Función Maestra para Procesar el Pago con MercadoPago
window.procesarPago = async () => {
  const token = localStorage.getItem("token");
  if (!token) {
    alert("¡Ups! Necesitas iniciar sesión para poder pagar tu orden 🔐");
    window.location.href = "/index.html";
    return;
  }

  const carrito = obtenerCarrito();
  if (carrito.length === 0) return alert("Tu carrito está vacío 🥺");

  const btnPagar = document.getElementById("btn-pagar");
  btnPagar.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Conectando...';
  btnPagar.disabled = true;

  try {
    const { preferenceId } = await apiService.orders.createPreference(carrito);

    const mp = new MercadoPago('APP_USR-5847f4c2-1dbe-41be-b0df-70332f2de7a0', { locale: 'es-MX' });

    btnPagar.style.display = 'none';

    mp.bricks().create("wallet", "wallet_container", {
      initialization: { preferenceId: preferenceId },
      customization: { texts: { valueProp: 'smart_option' } }
    });

  } catch (error) {
    console.error("Error en pago:", error);
    alert("Hubo un error al conectar con el servidor de pago. Intenta de nuevo.");
    
    btnPagar.innerHTML = 'PAGAR Y ORDENAR';
    btnPagar.disabled = false;
  }
};

//   CATÁLOGO Y FILTROS DE CATEGORÍAS

// Guardamos los productos en memoria para no saturar MongoDB cada vez que filtran
let inventarioGlobal = []; 

const cargarCatalogo = async (categoriaFiltro = "Todo") => {
  const contenedor = document.getElementById("catalogo-productos");
  if (!contenedor) return;

  try {
    // Solo pedimos a la BD la primera vez
    if (inventarioGlobal.length === 0) {
      contenedor.innerHTML = '<p style="text-align:center; width:100%; color: var(--text-secondary);">Cargando menú...</p>';
      inventarioGlobal = await apiService.products.getAll();
    }

    contenedor.innerHTML = "";

    // LÓGICA DE FILTRADO
    let productosAMostrar = inventarioGlobal;
    
    if (categoriaFiltro !== "Todo") {
      // Limpiamos el nombre del botón (Ej. "☕ Desayunos" -> "Desayunos")
      const nombreLimpio = categoriaFiltro.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ ]/g, '').trim();
      
      // Filtramos la lista global buscando esa categoría
      productosAMostrar = inventarioGlobal.filter(p => 
        p.categoria && p.categoria.toLowerCase() === nombreLimpio.toLowerCase()
      );
    }

    if (productosAMostrar.length === 0) {
      contenedor.innerHTML = '<p style="text-align:center; width:100%;">No hay platillos en esta categoría por ahora 🥺</p>';
      return;
    }

    // Dibujamos las tarjetas filtradas
    productosAMostrar.forEach(producto => {
      const tarjetaHTML = `
        <article class="menu-card" style="background: var(--surface); border-radius: 15px; border: 1px solid var(--border); overflow: hidden;">
          <div style="height: 150px; background: var(--elevated); display: flex; align-items: center; justify-content: center; overflow: hidden;">
            ${producto.imagenUrl 
                ? `<img src="${producto.imagenUrl}" style="width:100%; height:100%; object-fit:cover;">` 
                : `<i class="fa-solid fa-utensils" style="font-size: 40px; color: var(--accent)"></i>`
            }
          </div>
          <div style="padding: 15px">
            <h4 style="margin: 0; font-size: 16px">${producto.nombre}</h4>
            <p style="color: var(--text-secondary); font-size: 12px; margin: 5px 0;">${producto.descripcion || 'Platillo de cafetería'}</p>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 10px;">
              <span style="font-weight: 900; color: var(--success); font-size: 18px">$${Number(producto.precio).toFixed(2)}</span>
              
              <button class="tc-btn-main" style="width: 35px; height: 35px; border-radius: 50%; padding: 0;" 
                      onclick="window.agregarAlCarrito('${producto._id}', '${producto.nombre}', ${producto.precio}, '${producto.imagenUrl || ''}')">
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
    contenedor.innerHTML = '<p style="color: #ef4444; text-align:center;">Error al conectar con la base de datos.</p>';
  }
};


document.addEventListener("DOMContentLoaded", () => {

  renderizarCarrito();
  // 1. Activar el contador si ya hay productos guardados
  setTimeout(() => {
    if (typeof actualizarContadorCarrito === "function") actualizarContadorCarrito();
  }, 500);

  // 2. Lógica para que los chips (filtros) funcionen y cambien de color
  const chips = document.querySelectorAll(".tc-chip");
  
  if (chips.length > 0) {
    chips.forEach(chip => {
      chip.addEventListener("click", (e) => {
        // Quitar la clase 'active' de todos los botones
        chips.forEach(c => c.classList.remove("active"));
        
        // Poner la clase 'active' al botón que se hizo clic
        e.target.classList.add("active");
        
        // Recargar el catálogo pasándole el texto del botón
        cargarCatalogo(e.target.textContent);
      });
    });
  }
});