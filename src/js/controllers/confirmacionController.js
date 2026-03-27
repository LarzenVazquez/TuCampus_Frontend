import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../sessionManager.js";

document.addEventListener("DOMContentLoaded", async () => {
  console.log("Iniciando validacion de pedido...");

  // 1. Leer los parametros que Mercado Pago inyecta en la URL tras el pago
  const urlParams = new URLSearchParams(window.location.search);
  const status = urlParams.get("status") || urlParams.get("collection_status");
  const paymentId = urlParams.get("payment_id");

  console.log("Datos de la URL:", { status, paymentId });

  // Verificamos si el pago fue aprobado o si al menos existe un ID de transaccion
  if (status === "approved" || paymentId) {
    await procesarOrdenExitosa();
  } else {
    alert("No se detectaron datos de pago validos. Redirigiendo a la tienda.");
    window.location.href = "/store/index.html";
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

    // 2. Comunicacion con el backend: enviamos el carrito para crear la orden formal
    // El backend debe devolver el orderId y la data para el QR
    const res = await apiService.orders.checkout("Tarjeta", cart);
    console.log("Respuesta del servidor:", res);

    if (res.status === "success") {
      // 3. Limpiar el carrito local tras el exito
      if (user) {
        localStorage.removeItem(`cart_${user.email}`);
        window.dispatchEvent(new Event("cart-updated"));
      }

      // 4. Actualizar la interfaz de usuario (HTML)
      const orderIdVisual = res.orderId.slice(-5).toUpperCase();

      const orderDisplay = document.getElementById("order-id-display");
      const totalDisplay = document.getElementById("total-paid-display");
      const qrContainer = document.getElementById("qr-container");

      if (orderDisplay) {
        orderDisplay.innerHTML = `Tu orden <strong>#ORD-${orderIdVisual}</strong> ha sido enviada a cocina.`;
      }
      if (totalDisplay) {
        totalDisplay.textContent = `$${totalPagado.toFixed(2)}`;
      }

      // 5. Generar el codigo QR para que el alumno lo muestre al recoger
      if (qrContainer) {
        qrContainer.innerHTML = `
                    <img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${res.qrData}" 
                         alt="QR del Pedido" 
                         style="width: 150px; height: 150px; border-radius: 8px; border: 4px solid white;">
                `;
      }
    }
  } catch (error) {
    const mensajeBackend =
      error.response?.data?.message || "Error desconocido en el servidor";
    console.error("ERROR DEL BACKEND:", error.response?.data || error);

    alert(`El backend rechazo el procesamiento: "${mensajeBackend}"`);
    window.location.href = "/store/index.html";
  }
}
