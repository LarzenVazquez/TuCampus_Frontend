import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../sessionManager.js";
import { toast } from "../toast.js";

document.addEventListener("DOMContentLoaded", async () => {
  // 1. Obtener el ID de la URL
  const urlParams = new URLSearchParams(window.location.search);
  const productId = urlParams.get("id");

  if (!productId) {
    toast.error("Producto no encontrado");
    setTimeout(() => window.location.href = "/store/index.html", 2000);
    return;
  }

  let productoActual = null;
  let cantidadSeleccionada = 1;

  try {
    // 2. Traer los datos del backend
    const response = await apiService.products.getAll(); 
    productoActual = response.find(p => p._id === productId);

    if (!productoActual) throw new Error("El producto no existe");

    // 3. Pintar los datos en el HTML
    document.getElementById("prod-title").textContent = productoActual.nombre;
    document.getElementById("prod-price").textContent = `$${productoActual.precio.toFixed(2)}`;
    document.getElementById("prod-desc").textContent = productoActual.descripcion || "Sin descripción disponible.";
    document.getElementById("prod-category").textContent = `🍔 ${productoActual.categoria || productoActual.tipo}`;
    
    const statusSpan = document.getElementById("prod-status");
    if (productoActual.stock > 0) {
      statusSpan.textContent = `Disponible: ${productoActual.stock}`;
      statusSpan.style.color = "var(--success)";
      statusSpan.style.background = "rgba(34, 197, 94, 0.1)";
    } else {
      statusSpan.textContent = "Agotado";
      statusSpan.style.color = "#ff4444";
      statusSpan.style.background = "rgba(255, 68, 68, 0.1)";
      document.getElementById("btn-add-cart").disabled = true;
      document.getElementById("btn-add-cart").style.opacity = "0.5";
    }

    const imgEl = document.getElementById("prod-img");
    const iconEl = document.getElementById("prod-icon");
    if (productoActual.imagenUrl) {
      imgEl.src = productoActual.imagenUrl;
      imgEl.style.display = "block";
      iconEl.style.display = "none";
    } else {
      iconEl.className = "fa-solid fa-burger"; // Icono por defecto si no hay foto
    }

    // 4. Configurar botones de cantidad
    document.getElementById("btn-plus").addEventListener("click", () => {
      if (cantidadSeleccionada >= 5) {
        return toast.info("Máximo 5 unidades por pedido.");
      }
      if (cantidadSeleccionada >= productoActual.stock) {
        return toast.warning(`Solo hay ${productoActual.stock} en stock.`);
      }
      cantidadSeleccionada++;
      document.getElementById("prod-qty").textContent = cantidadSeleccionada;
    });

    document.getElementById("btn-minus").addEventListener("click", () => {
      if (cantidadSeleccionada > 1) {
        cantidadSeleccionada--;
        document.getElementById("prod-qty").textContent = cantidadSeleccionada;
      }
    });

    // 5. Configurar Añadir al carrito
    document.getElementById("btn-add-cart").addEventListener("click", async () => {
      await agregarAlCarrito(productoActual, cantidadSeleccionada);
    });

  } catch (error) {
    console.error(error);
    toast.error("Hubo un problema al cargar el producto.");
  }
});

// Lógica de Carrito (Similar a la del Store, pero aceptando cantidades dinámicas)
async function agregarAlCarrito(producto, cantidad) {
  const user = sessionManager.getUser();
  if (!user) return toast.info("Debes iniciar sesión para comprar");

  const cartKey = `cart_${user.email}`;
  let cart = JSON.parse(localStorage.getItem(cartKey)) || [];

  const index = cart.findIndex((item) => item.productId === producto._id);
  const cantidadEnCarrito = index > -1 ? cart[index].cantidad : 0;

  // Validación de stock reforzada
  if (cantidadEnCarrito + cantidad > producto.stock) {
    return toast.warning(`¡Ups! Superas el stock disponible (${producto.stock}). Ya tienes ${cantidadEnCarrito} en tu carrito.`);
  }

  if (index > -1) {
    cart[index].cantidad += cantidad;
    cart[index].stock = producto.stock; 
  } else {
    cart.push({
      productId: producto._id,
      nombre: producto.nombre,
      precio: producto.precio,
      imagenUrl: producto.imagenUrl,
      cantidad: cantidad,
      stock: producto.stock, 
    });
  }

  localStorage.setItem(cartKey, JSON.stringify(cart));
  
  // Refrescar el globito del header
  window.dispatchEvent(new Event("cart-updated"));
  toast.success(`Se agregaron ${cantidad} ${producto.nombre} al carrito 🛒`);

  try {
    const total = cart.reduce((acc, i) => acc + i.precio * i.cantidad, 0);
    if (apiService.orders && apiService.orders.saveCart) {
      await apiService.orders.saveCart(cart, total);
    }
  } catch (error) {
    console.warn("Fallo guardado en DB remoto, pero está en local.");
  }
}