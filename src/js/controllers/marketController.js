import { apiService } from "../../services/apiservices.js"; 
import { toast } from "../toast.js";
import { confirmDialog } from "../confirmDialog.js";

export const marketController = {
  /**
   * --- SECCIÓN USUARIO (MARKETPLACE) ---
   */

  // Inicializa el muro principal de ventas
  async initMarketplace() {
    const grid = document.getElementById("market-grid");
    if (!grid) return;

    try {
      grid.innerHTML =
        '<p style="grid-column: 1/-1; text-align: center;">Buscando tesoros...</p>';

      // Validamos que el servicio exista antes de llamar
      if (!apiService.market || !apiService.market.getAll) {
        throw new Error(
          "El servicio de Market no está definido en apiServices.js",
        );
      }

      const productos = await apiService.market.getAll();

      if (!productos || productos.length === 0) {
        grid.innerHTML =
          '<p style="grid-column: 1/-1; text-align: center; opacity: 0.6;">No hay nada en venta por ahora.</p>';
        return;
      }

      this.renderProducts(productos, grid);
    } catch (error) {
      console.error("Market Error:", error);
      toast.error("Error al conectar con el Marketplace");
      grid.innerHTML =
        '<p style="grid-column: 1/-1; text-align: center; color: var(--error);">Error al cargar productos.</p>';
    }
  },

  // Carga los anuncios del usuario logueado
  async loadMyAnuncios(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    try {
      const items = await apiService.market.getMyItems();

      if (!items || items.length === 0) {
        container.innerHTML =
          '<p style="grid-column: 1/-1; text-align: center; opacity: 0.6;">Aún no has publicado nada.</p>';
        return;
      }

      this.renderMyItems(items, container);
    } catch (error) {
      console.error("MyItems Error:", error);
      toast.error("Error al cargar tus anuncios");
    }
  },

  async handlePublish(event) {
    event.preventDefault();
    const form = event.target;
    const btn = document.getElementById("btn-publicar");

    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> PUBLICANDO...';

    try {
      const rawData = Object.fromEntries(new FormData(form));
      const productData = {
        titulo: rawData.titulo,
        precio: parseFloat(rawData.precio),
        descripcion: rawData.descripcion,
        categoria: rawData.categoria,
        imagenes: [
          "https://images.unsplash.com/photo-1526304640581-d334cdbbf45e",
        ],
      };

      await apiService.market.publish(productData);
      toast.success("¡Producto enviado a revisión!");

      setTimeout(() => {
        window.location.href = "/marketplace/mis-anuncios.html";
      }, 1500);
    } catch (error) {
      toast.error(error.response?.data?.message || "No se pudo publicar");
      btn.disabled = false;
      btn.innerHTML = "PUBLICAR AHORA";
    }
  },

  async deleteAnuncio(id) {
    const ok = await confirmDialog({
      title: "Eliminar anuncio",
      message: "¿Seguro que quieres eliminar este anuncio? Esta acción no se puede deshacer.",
      confirmText: "Eliminar",
      danger: true,
    });
    if (!ok) return;

    try {
      await apiService.market.delete(id);
      toast.success("Anuncio eliminado");
      this.loadMyAnuncios("mis-anuncios-container");
    } catch (error) {
      toast.error("No se pudo eliminar el anuncio");
    }
  },

  /**
   * --- SECCIÓN ADMINISTRADOR (MODERACIÓN) ---
   */

  async loadPendingItems() {
    const container = document.getElementById("admin-market-container");
    if (!container) return;

    try {
      const items = await apiService.market.getPending();

      if (!items || items.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 40px; opacity: 0.5;">
                <i class="fa-solid fa-check-double" style="font-size: 48px; margin-bottom: 10px;"></i>
                <p>No hay anuncios pendientes de revisión.</p>
            </div>`;
        return;
      }

      container.innerHTML = items
        .map(
          (item) => `
        <div class="tc-card" style="display: flex; gap: 15px; align-items: center; padding: 15px; margin-bottom: 10px;">
            <img src="${item.imagenes?.[0] || "https://via.placeholder.com/80"}" 
                 style="width: 80px; height: 80px; object-fit: cover; border-radius: 8px;">
            
            <div style="flex-grow: 1;">
                <h4 style="margin: 0;">${item.titulo}</h4>
                <p style="margin: 5px 0; font-size: 13px; color: var(--text-secondary);">
                    Vendedor: <b>${item.nombreVendedor}</b> | $${Number(item.precio).toFixed(2)}
                </p>
                <p style="font-size: 12px; margin: 0; opacity: 0.8;">${item.descripcion}</p>
            </div>

            <div style="display: flex; gap: 8px;">
                <button onclick="approveItem('${item._id}')" class="tc-btn-main" 
                        style="background: #22c55e; width: 40px; height: 40px; padding: 0; border: none; color: white; cursor: pointer;">
                    <i class="fa-solid fa-check"></i>
                </button>
                <button onclick="rejectItem('${item._id}')" class="tc-btn-main" 
                        style="background: #ef4444; width: 40px; height: 40px; padding: 0; border: none; color: white; cursor: pointer;">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
        </div>
      `,
        )
        .join("");
    } catch (error) {
      toast.error("Error al cargar solicitudes");
    }
  },

  async handleStatus(id, status, motivo = "") {
    try {
      // Usamos moderate o updateStatus según como lo tengas en apiServices
      await apiService.market.moderate(id, status, motivo);
      toast.success(
        status === "activo" ? "Anuncio aprobado" : "Anuncio rechazado",
      );
      this.loadPendingItems();
    } catch (error) {
      toast.error("Error al procesar la solicitud");
    }
  },

  /**
   * --- RENDERIZADORES AUXILIARES ---
   */

renderProducts(productos, container) {
    container.innerHTML = productos
      .map(
        (prod) => `
      <article class="menu-card" data-id="${prod._id}" style="position: relative;">
        <a href="/marketplace/producto.html?id=${prod._id}" style="text-decoration: none; color: inherit; display: block;">
          <div style="height: 120px; background: var(--elevated); display: flex; align-items: center; justify-content: center; border-radius: 12px 12px 0 0; overflow: hidden;">
            ${
              prod.imagenes?.[0]
                ? `<img src="${prod.imagenes[0]}" style="width: 100%; height: 100%; object-fit: cover;">`
                : `<i class="fa-solid fa-tag" style="font-size: 40px; color: var(--accent)"></i>`
            }
          </div>
          <div class="menu-info" style="padding: 15px; padding-bottom: 0;">
            <h4 style="margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${prod.titulo}</h4>
            <p style="font-size: 12px; color: var(--text-secondary)">Vendedor: ${prod.nombreVendedor || "Usuario"}</p>
          </div>
        </a>

        <div style="display: flex; justify-content: space-between; align-items: center; padding: 15px;">
          <span style="font-weight: 900; color: var(--accent)">$${Number(prod.precio).toFixed(2)}</span>
          <a href="/marketplace/chat.html?vendedor_id=${prod.vendedorId}&producto_id=${prod._id}" 
             style="background: var(--accent); color: white; border: none; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; text-decoration: none; position: relative; z-index: 2;">
            <i class="fa-solid fa-comment-dots"></i>
          </a>
        </div>
      </article>
    `,
      )
      .join("");
  },

  renderMyItems(items, container) {
    const statusColors = {
      pendiente: { bg: "#5a4a1a", text: "#e0b840" },
      activo: { bg: "#1a2e1a", text: "#7ec87e" },
      rechazado: { bg: "#2e1a1a", text: "#e07070" },
    };

    container.innerHTML = items
      .map((item) => {
        const color = statusColors[item.estatus] || {
          bg: "#333",
          text: "#fff",
        };
        return `
        <article class="tc-card" style="display: flex; align-items: center; gap: 15px; padding: 20px; margin-bottom: 10px;">
          <div style="width: 60px; height: 60px; background: var(--elevated); border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; overflow: hidden;">
            ${
              item.imagenes?.[0]
                ? `<img src="${item.imagenes[0]}" style="width: 100%; height: 100%; object-fit: cover;">`
                : `<i class="fa-solid fa-tag" style="font-size: 24px; color: var(--accent)"></i>`
            }
          </div>
          <div style="flex-grow: 1">
            <div style="display: flex; align-items: center; gap: 8px">
              <h4 style="margin: 0; font-size: 16px">${item.titulo}</h4>
              <span style="font-size: 9px; padding: 2px 6px; border-radius: 4px; background: ${color.bg}; color: ${color.text}; text-transform: uppercase; font-weight: bold;">
                ${item.estatus}
              </span>
            </div>
            <p style="margin: 5px 0; color: #22c55e; font-weight: 800">$${Number(item.precio).toFixed(2)}</p>
            ${item.motivoRechazo ? `<p style="font-size: 11px; color: #e07070; margin: 0;">Nota: ${item.motivoRechazo}</p>` : ""}
          </div>
          <div style="display: flex; flex-direction: column; gap: 10px">
            <i class="fa-solid fa-trash-can" style="color: #ff4444; cursor: pointer; padding: 10px;" 
               onclick="deleteAnuncio('${item._id}')"></i>
          </div>
        </article>
      `;
      })
      .join("");
  },
};

// --- IMPORTANTE: EXPOSICIÓN GLOBAL ---
window.marketController = marketController;
window.deleteAnuncio = (id) => marketController.deleteAnuncio(id);
window.approveItem = (id) => marketController.handleStatus(id, "activo");
window.rejectItem = (id) => {
  const motivo = prompt("Motivo del rechazo (opcional):") || "";
  marketController.handleStatus(id, "rechazado", motivo);
};

// Inicialización automática si grid existe
document.addEventListener("DOMContentLoaded", () => {
  if (document.getElementById("market-grid"))
    marketController.initMarketplace();
  if (document.getElementById("mis-anuncios-container"))
    marketController.loadMyAnuncios("mis-anuncios-container");
  if (document.getElementById("admin-market-container"))
    marketController.loadPendingItems();
});
