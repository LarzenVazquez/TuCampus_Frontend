import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../sessionManager.js";
import { toast } from "../toast.js";

document.addEventListener("DOMContentLoaded", async () => {
  console.log("Iniciando validacion de pedido...");

  // 1. Leer los parametros que Mercado Pago inyecta en la URL tras el pago
  const urlParams = new URLSearchParams(window.location.search);
  const status = urlParams.get("status");
  const collection_status = urlParams.get("collection_status");
  const payment_id = urlParams.get("payment_id");
  const merchant_order_id = urlParams.get("merchant_order_id");

  console.log("Datos de la URL:", { status, payment_id, collection_status });

  // Verificamos si el pago fue aprobado por cualquiera de los campos que envía MP
  const hasValidStatus =
    status === "approved" || collection_status === "approved";
  const hasPaymentId = payment_id || merchant_order_id;

  if (hasValidStatus || hasPaymentId) {
    // Si hay indicios de pago exitoso, procesamos la orden en el backend
    await procesarOrdenExitosa();
  } else {
    console.error("Mercado Pago no retorno datos validos");
    toast.error("Error: Mercado Pago no confirmo el pago. Intenta de nuevo.");

    // Redirigir al carrito para que el usuario intente pagar de nuevo
    setTimeout(() => {
      window.location.href = "/store/carrito.html";
    }, 2000);
  }
});

async function procesarOrdenExitosa() {
  try {
    const user = sessionManager.getUser();
    let totalPagado = 0;
    let cart = [];

    // Recuperamos el carrito local antes de borrarlo
    if (user) {
      const cartKey = `cart_${user.email}`;
      cart = JSON.parse(localStorage.getItem(cartKey)) || [];
      totalPagado = cart.reduce(
        (acc, item) => acc + item.precio * item.cantidad,
        0,
      );
    }

    if (cart.length === 0) {
      throw new Error("El carrito esta vacio o ya fue procesado.");
    }

    console.log(
      "Llamando al backend para procesar checkout y descontar stock...",
    );

    // 2. Comunicacion con el backend: enviamos el carrito para crear la orden formal en SQL/Mongo
    const res = await apiService.orders.checkout("Tarjeta", cart);
    console.log("Respuesta del servidor:", res);

    // Verificamos el status de la respuesta del backend unificado
    if (res.status === "success" || res.orderId) {
      // 3. Limpiar el carrito local tras el exito
      if (user) {
        localStorage.removeItem(`cart_${user.email}`);
        window.dispatchEvent(new Event("cart-updated"));
      }

      // 4. Actualizar la interfaz de usuario (HTML)
      // Usamos el ID de la orden generado (sea de Mongo o SQL)
      const orderIdVisual = res.orderId
        ? res.orderId.slice(-5).toUpperCase()
        : "TEMP";

      const orderDisplay = document.getElementById("order-id-display");
      const totalDisplay = document.getElementById("total-paid-display");
      const qrContainer = document.getElementById("qr-container");
      const btnRastrear = document.getElementById("btn-rastrear");

      if (orderDisplay) {
        orderDisplay.innerHTML = `Tu orden <strong>#ORD-${orderIdVisual}</strong> ha sido enviada a cocina.`;
      }
      if (totalDisplay) {
        totalDisplay.textContent = `$${totalPagado.toFixed(2)}`;
      }
      if (btnRastrear && res.orderId) {
        btnRastrear.style.display = "block";
        btnRastrear.onclick = () => {
          window.location.href = `/store/tracking.html?orderId=${res.orderId}`;
        };
      }

      // 5. Generar el codigo QR con la data que envia el backend para la validacion posterior
      if (qrContainer && res.qrData) {
        qrContainer.innerHTML = `
            <img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${res.qrData}" 
                 alt="QR del Pedido" 
                 style="width: 150px; height: 150px; border-radius: 12px; border: 4px solid white; box-shadow: 0 4px 15px rgba(0,0,0,0.1);">
        `;
      }

      toast.success("¡Pago procesado con exito!");
    }
  } catch (error) {
    const mensajeBackend =
      error.response?.data?.message || "Error desconocido en el servidor";
    console.error("ERROR DEL BACKEND:", error.response?.data || error);

    toast.error(`El backend rechazo el procesamiento: "${mensajeBackend}"`);

    // Si falla el procesamiento en el backend, regresamos a la tienda
    setTimeout(() => {
      window.location.href = "/store/index.html";
    }, 3000);
  }
}
