import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../sessionManager.js";
import { toast } from "../toast.js";

document.addEventListener("DOMContentLoaded", async () => {
  console.log("🚀 Iniciando validación de pedido...");

  const urlParams = new URLSearchParams(window.location.search);
  const status = urlParams.get("status");
  const collection_status = urlParams.get("collection_status");
  const payment_id = urlParams.get("payment_id");
  const merchant_order_id = urlParams.get("merchant_order_id");

  console.log("📍 URL completa:", window.location.href);
  console.log("📍 Parámetros:", Object.fromEntries(new URLSearchParams(window.location.search)));

  const hasValidStatus = (status === "approved") || (collection_status === "approved");
  const hasPaymentId = payment_id || merchant_order_id;

  if (!hasValidStatus && !hasPaymentId) {
    console.error("❌ MP no retornó datos válidos");
    toast.error("Error: Mercado Pago no confirmó el pago. Intenta de nuevo.");
    window.location.href = "/store/carrito.html";
    return;
  }

  // ✅ ESTA LÍNEA ES LA QUE FALTABA
  await procesarOrdenExitosa();
});

async function procesarOrdenExitosa() {
  try {
    const user = sessionManager.getUser();
    let totalPagado = 0;
    let cart = []; // <-- Lo definimos para poder mandarlo al backend

    if (user) {
      const cartKey = `cart_${user.email}`;
      cart = JSON.parse(localStorage.getItem(cartKey)) || [];
      totalPagado = cart.reduce((acc, item) => acc + item.precio * item.cantidad, 0);
    }

    console.log("⏳ Llamando al backend (/checkout) para bajar stock y crear QR...");
    
    // 2. ¡AQUÍ ESTÁ LA MAGIA! Le pasamos el carrito (cart) al backend
    const res = await apiService.orders.checkout("Tarjeta", cart);
    console.log("✅ Respuesta del servidor:", res);

    if (res.status === "success") {
      // 3. Limpiar mochila local
      if (user) {
        localStorage.removeItem(`cart_${user.email}`);
        window.dispatchEvent(new Event("cart-updated"));
      }

      // 4. Inyectar datos en el HTML
      const orderIdVisual = res.orderId.slice(-5).toUpperCase();
      document.getElementById("order-id-display").innerHTML = `Tu orden <strong>#ORD-${orderIdVisual}</strong> ha sido enviada a cocina.`;
      document.getElementById("total-paid-display").textContent = `$${totalPagado.toFixed(2)}`;

      // 5. Dibujar QR
      const qrContainer = document.getElementById("qr-container");
      qrContainer.innerHTML = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${res.qrData}" alt="QR del Pedido" style="width: 150px; height: 150px; border-radius: 8px;">`;
    }
  } catch (error) {
    // 🔥 MODO DETECTIVE: Mostramos exactamente de qué se queja el backend
    const mensajeBackend = error.response?.data?.message || "Error desconocido en el servidor";
    console.error("❌ ERROR DEL BACKEND:", error.response?.data || error);
    
    // Esta alerta te dirá el motivo exacto, ej: "No tienes un carrito activo" o "No hay stock"
    toast.error(`El backend rechazó el pago. Motivo exacto: "${mensajeBackend}"`);
  }
}