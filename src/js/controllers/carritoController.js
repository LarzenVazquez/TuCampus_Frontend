import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../sessionManager.js";
import { toast } from "../toast.js";

// Inicializa Mercado Pago con la Public Key funcional (HEAD)
const mp = new MercadoPago("APP_USR-082dbfd4-6ef7-476c-8e90-5c6296ad3cb8", {
  locale: "es-MX",
});

document.addEventListener("DOMContentLoaded", () => {
  const btnPagar = document.getElementById("btn-pagar");

  // Carga inicial de la interfaz
  renderCarrito();

  // Evento para procesar el pago
  btnPagar?.addEventListener("click", procesarPago);
});

async function renderCarrito() {
  const user = sessionManager.getUser();
  const container = document.getElementById("cart-items-container");
  const subtotalDisplay = document.getElementById("cart-subtotal-price");
  const totalDisplay = document.getElementById("cart-total-price");
  const summarySection = document.getElementById("checkout-summary-section");

  if (!user || !container) return;

  const cartKey = `cart_${user.email}`;
  const cart = JSON.parse(localStorage.getItem(cartKey)) || [];

  // --- ESTADO: CARRITO VACÍO ---
  if (cart.length === 0) {
    container.innerHTML = `
            <div class="cart-empty-state" style="text-align: center; padding: 60px 20px; background: var(--bg-secondary); border-radius: 20px;">
                <i class="fa-solid fa-cookie-bite" style="font-size: 4rem; color: var(--bg-primary); margin-bottom: 20px;"></i>
                <h3 style="margin-bottom: 10px;">Tu carrito tiene hambre</h3>
                <p style="color: var(--text-secondary);">Agrega algo delicioso para continuar.</p>
                <a href="/store/index.html" class="tc-btn-main" style="display: inline-block; margin-top: 25px; text-decoration: none; padding: 12px 25px; border-radius: 12px; background: var(--bg-primary); color: white;">Ver Menú</a>
            </div>`;

    if (summarySection) {
      summarySection.style.opacity = "0.5";
      summarySection.style.pointerEvents = "none";
    }
    if (subtotalDisplay) subtotalDisplay.textContent = "$0.00";
    if (totalDisplay) totalDisplay.textContent = "$0.00";
    return;
  }

  // --- ESTADO: RENDERIZAR ITEMS ---
  if (summarySection) {
    summarySection.style.opacity = "1";
    summarySection.style.pointerEvents = "all";
  }

  container.innerHTML = "";
  let totalAcumulado = 0;

  cart.forEach((item, index) => {
    totalAcumulado += item.precio * item.cantidad;

    const card = document.createElement("div");
    card.className = "cart-item-card";
    card.style =
      "background: var(--bg-secondary); padding: 15px; border-radius: 18px; margin-bottom: 15px; display: flex; align-items: center; gap: 15px; border: 1px solid rgba(255,255,255,0.1);";

    const imgUrl = item.imagenUrl || "/img/placeholder-food.jpg";

    card.innerHTML = `
            <div class="cart-item-img" style="width: 60px; height: 60px; border-radius: 12px; overflow: hidden; flex-shrink: 0;">
                <img src="${imgUrl}" style="width: 100%; height: 100%; object-fit: cover;">
            </div>
            <div style="flex-grow: 1;">
                <h4 style="margin: 0; font-size: 1rem; font-weight: 700;">${item.nombre}</h4>
                <p style="color: var(--accent); font-weight: 900; margin: 4px 0;">$${Number(item.precio || 0).toFixed(2)}</p>
            </div>
            <div style="display: flex; align-items: center; gap: 12px; background: var(--bg-primary); padding: 6px 10px; border-radius: 12px;">
                <button class="btn-qty minus" data-index="${index}" style="background:none; border:none; color:var(--text-primary); cursor:pointer;"><i class="fa-solid fa-minus"></i></button>
                <span style="font-weight: 900; width: 20px; text-align: center;">${item.cantidad}</span>
                <button class="btn-qty plus" data-index="${index}" style="background:none; border:none; color:var(--text-primary); cursor:pointer;"><i class="fa-solid fa-plus"></i></button>
            </div>
            <button class="btn-delete" data-index="${index}" style="background:none; border:none; color:var(--text-secondary); cursor:pointer; padding: 5px;">
                <i class="fa-solid fa-trash-can" style="font-size: 1.1rem;"></i>
            </button>
        `;
    container.appendChild(card);
  });

  // Eventos de botones
  container
    .querySelectorAll(".minus")
    .forEach(
      (btn) =>
        (btn.onclick = (e) =>
          actualizarCantidad(parseInt(e.currentTarget.dataset.index), -1)),
    );
  container
    .querySelectorAll(".plus")
    .forEach(
      (btn) =>
        (btn.onclick = (e) =>
          actualizarCantidad(parseInt(e.currentTarget.dataset.index), 1)),
    );
  container
    .querySelectorAll(".btn-delete")
    .forEach(
      (btn) =>
        (btn.onclick = (e) =>
          eliminarDelCarrito(parseInt(e.currentTarget.dataset.index))),
    );

  if (subtotalDisplay)
    subtotalDisplay.textContent = `$${totalAcumulado.toFixed(2)}`;
  if (totalDisplay) totalDisplay.textContent = `$${totalAcumulado.toFixed(2)}`;
}

async function actualizarCantidad(index, cambio) {
  const user = sessionManager.getUser();
  const cartKey = `cart_${user.email}`;
  let cart = JSON.parse(localStorage.getItem(cartKey));

  // ✨ VALIDACIÓN DE STOCK AL INCREMENTAR (+)
  if (cambio > 0) {
    // Si el producto ya estaba guardado antes de esta actualización, le ponemos 99 de límite por seguridad
    const stockMaximo = cart[index].stock || 99;
    if (cart[index].cantidad >= stockMaximo) {
      toast.warning(
        `Límite alcanzado. Solo nos quedan ${stockMaximo} en stock.`,
      );
      return;
    }
  }

  cart[index].cantidad += cambio;
  if (cart[index].cantidad <= 0) cart.splice(index, 1);

  await sincronizar(cart);
}

async function eliminarDelCarrito(index) {
  const user = sessionManager.getUser();
  const cartKey = `cart_${user.email}`;
  let cart = JSON.parse(localStorage.getItem(cartKey));

  cart.splice(index, 1);
  await sincronizar(cart);
}

async function sincronizar(cart) {
  const user = sessionManager.getUser();
  if (!user) return;

  localStorage.setItem(`cart_${user.email}`, JSON.stringify(cart));

  try {
    if (apiService.orders?.saveCart) {
      const total = cart.reduce((acc, i) => acc + i.precio * i.cantidad, 0);
      await apiService.orders.saveCart(cart, total);
    }
  } catch (err) {
    console.warn("No se pudo sincronizar el carrito con la DB:", err);
  }

  renderCarrito();
  cartManager.notify();
}

async function procesarPago(e) {
  const btn = e.currentTarget;
  const user = sessionManager.getUser();
  const cartKey = `cart_${user.email}`;
  const cart = JSON.parse(localStorage.getItem(cartKey)) || [];

  if (cart.length === 0) {
    toast.warning("Agrega productos al carrito primero.");
    return;
  }

  try {
    btn.disabled = true;
    btn.innerHTML =
      '<i class="fa-solid fa-circle-notch fa-spin"></i> Procesando...';

    const total = cart.reduce((acc, i) => acc + i.precio * i.cantidad, 0);
    await apiService.orders.saveCart(cart, total);

    const response = await apiService.orders.createPreference(cart);
    const urlPago = response.url_pago || response.data?.url_pago;

    if (!urlPago) throw new Error("No hay URL de pago disponible");

    window.location.href = urlPago;
  } catch (err) {
    console.error("Error en Pago:", err);

    // ✨ ATRAPAMOS EL ERROR DE STOCK DEL BACKEND
    const mensajeError =
      err.response?.data?.message ||
      err.message ||
      "Error al procesar el pago.";
    toast.error("⚠️ " + mensajeError);

    // Si el error viene del backend (ej. alguien más compró el producto), recargamos la página para actualizar
    if (err.response) {
      setTimeout(() => {
        window.location.reload();
      }, 2500);
    } else {
      btn.disabled = false;
      btn.innerHTML = "PAGAR Y ORDENAR";
    }
  }
}

export const cartManager = {
  updateBadge() {
    const user = sessionManager.getUser();
    const badge = document.getElementById("cart-badge");
    if (!badge || !user) return;

    const cart = JSON.parse(localStorage.getItem(`cart_${user.email}`)) || [];
    const count = cart.reduce((acc, item) => acc + item.cantidad, 0);

    badge.textContent = count > 99 ? "99+" : count;
    badge.style.display = count > 0 ? "flex" : "none";
  },
  notify() {
    this.updateBadge();
    window.dispatchEvent(new Event("cart-updated"));
  },
};
