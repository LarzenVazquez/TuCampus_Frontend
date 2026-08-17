import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../sessionManager.js";
import { toast } from "../toast.js";
import { confirmDialog } from "../confirmDialog.js";

document.addEventListener("DOMContentLoaded", async () => {
  const user = sessionManager.getUser();
  const banner = document.getElementById("beca-status-banner");
  const container = document.getElementById("beca-menu-container");

  if (!user?.es_becado) {
    container.innerHTML = `
      <div style="text-align:center; padding: 50px 20px;">
        <i class="fa-solid fa-lock" style="font-size: 2.5rem; opacity: 0.3; margin-bottom: 15px;"></i>
        <h3>No tienes una beca activa</h3>
        <p style="color: var(--text-secondary);">Si crees que esto es un error, contacta a administración escolar.</p>
      </div>`;
    return;
  }

  await cargarMenuBeca();
});

async function cargarMenuBeca() {
  const container = document.getElementById("beca-menu-container");
  try {
    const { productos, yaReclamado } = await apiService.products.getMenuBeca();

    if (yaReclamado) {
      container.innerHTML = `
        <div style="text-align:center; padding: 50px 20px;">
          <i class="fa-solid fa-circle-check" style="font-size: 2.5rem; color: var(--success); margin-bottom: 15px;"></i>
          <h3>Ya reclamaste tu beca de hoy</h3>
          <p style="color: var(--text-secondary);">Vuelve mañana para reclamar tu siguiente platillo gratuito.</p>
        </div>`;
      return;
    }

    if (!productos || productos.length === 0) {
      container.innerHTML = `
        <div style="text-align:center; padding: 50px 20px;">
          <i class="fa-solid fa-utensils" style="font-size: 2.5rem; opacity: 0.3; margin-bottom: 15px;"></i>
          <h3>Aún no hay menú de beca publicado hoy</h3>
          <p style="color: var(--text-secondary);">La cocina todavía no define el platillo del día. Vuelve más tarde.</p>
        </div>`;
      return;
    }

    container.innerHTML = productos
      .map(
        (p) => `
      <div class="beca-dish-card">
        <img src="${p.imagenUrl || "/img/placeholder-food.jpg"}" alt="${p.nombre}">
        <div class="beca-dish-info">
          <h3>${p.nombre}</h3>
          <p>${p.descripcion || "Platillo del menú de beca de hoy."}</p>
          <p style="margin-top:4px; color: var(--success); font-weight:700;">
            <i class="fa-regular fa-clock"></i> ~${p.tiempoPrepMin} min de preparación
          </p>
        </div>
        <button
          class="tc-btn-main"
          style="width: auto; padding: 10px 18px; border-radius: 12px; white-space: nowrap;"
          onclick="window.reclamarBeca('${p.id}')"
        >
          Reclamar
        </button>
      </div>
    `,
      )
      .join("");
  } catch (error) {
    console.error("Error al cargar menú de beca:", error);
    container.innerHTML = `<p style="text-align:center; color:#ef4444; padding: 40px 0;">No se pudo cargar el menú de beca.</p>`;
  }
}

window.reclamarBeca = async (productId) => {
  const ok = await confirmDialog({
    title: "Confirmar beca",
    message:
      "Vas a usar tu beca alimenticia de hoy para este platillo. Solo puedes reclamar una vez al día. ¿Confirmas?",
    confirmText: "Confirmar",
  });
  if (!ok) {
    return;
  }

  const btn = event?.currentTarget;
  try {
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i>';
    }

    const respuesta = await apiService.orders.checkoutBeca(productId);
    toast.success("¡Beca reclamada! Tu orden ya está en cocina.");
    window.location.href = `/store/tracking.html?orderId=${respuesta.orderId}`;
  } catch (error) {
    console.error("Error al reclamar beca:", error);
    const mensaje =
      error.response?.data?.message ||
      error.message ||
      "No se pudo reclamar tu beca.";
    toast.error(mensaje);

    if (btn) {
      btn.disabled = false;
      btn.innerHTML = "Reclamar";
    }

    // Si ya reclamó hoy o se agotó el menú, refrescamos la vista.
    if (error.response?.status === 409 || error.response?.status === 403) {
      const banner = document.getElementById("beca-status-banner");
      if (banner) {
        banner.style.display = "block";
        banner.textContent = mensaje;
      }
    }
  }
};
