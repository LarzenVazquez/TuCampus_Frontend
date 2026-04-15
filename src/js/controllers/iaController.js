import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../sessionManager.js";
import { toast } from "../toast.js";

export const IaController = {
  container: null,
  form: null,
  input: null,
  statusBadge: null,
  debounceTimer: null,
  // Guardamos las sugerencias actuales para poder acceder a los datos completos del objeto al comprar
  currentSuggestions: [],

  FALLBACK_IMG:
    "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200&q=80",

  async init() {
    this.container = document.getElementById("recomendaciones-container");
    this.form = document.getElementById("neurona-form");
    this.input = document.getElementById("neurona-input");
    this.statusBadge = document.getElementById("ia-status-badge");

    if (!this.container || !this.form) return;

    this.form.addEventListener("submit", (e) => this.handleSearch(e));

    this.input.addEventListener("input", (e) => {
      clearTimeout(this.debounceTimer);
      const query = e.target.value.trim();
      if (query.length > 2) {
        this.debounceTimer = setTimeout(
          () => this.executeLiveSearch(query),
          500,
        );
      }
    });

    this.loadRecommendations();
  },

  async executeLiveSearch(prompt) {
    try {
      const data = await apiService.ia.ask(prompt);
      if (data.sugerencias) {
        this.currentSuggestions = data.sugerencias;
        this.renderCards(data.sugerencias, true);
      }
    } catch (error) {
      console.error("Error en búsqueda en vivo:", error);
    }
  },

  async loadRecommendations() {
    this.renderLoading();
    try {
      const data = await apiService.ia.getResults();
      const sugerencias = data.sugerencias || data;
      this.currentSuggestions = sugerencias;
      this.renderCards(sugerencias);

      if (this.statusBadge && sugerencias.length > 0) {
        const fecha = new Date(sugerencias[0].ultima_actualizacion);
        this.statusBadge.innerHTML = `<i class="fa-solid fa-clock"></i> IA Actualizada: ${fecha.getHours()}:${fecha.getMinutes().toString().padStart(2, "0")}`;
      }
    } catch (error) {
      this.renderError("No pude conectar con la IA de la cafetería.");
    }
  },

  async handleSearch(e) {
    e.preventDefault();
    const prompt = this.input.value.trim();
    if (!prompt) return;

    const btn = this.form.querySelector("button");
    const originalIcon = btn.innerHTML;

    try {
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
      btn.disabled = true;

      const data = await apiService.ia.ask(prompt);

      if (data.sugerencias && data.sugerencias.length > 0) {
        this.currentSuggestions = data.sugerencias;
        this.renderCards(data.sugerencias, true);
        toast.success("Sugerencias listas");
      } else {
        this.container.innerHTML = `<div style="text-align: center; padding: 40px; opacity: 0.7;"><p>No hay recomendaciones para ese criterio.</p></div>`;
      }
    } catch (error) {
      toast.error("Error al consultar la IA");
    } finally {
      btn.innerHTML = originalIcon;
      btn.disabled = false;
    }
  },

  renderCards(sugerencias, isSearch = false) {
    if (!Array.isArray(sugerencias) || sugerencias.length === 0) {
      this.container.innerHTML =
        '<p style="text-align: center; padding: 20px;">Sin tendencias por ahora.</p>';
      return;
    }

    const title = isSearch
      ? "✨ Sugerencias para ti"
      : "🔥 Tendencias de la hora";
    const sectionTitle = this.container.previousElementSibling;
    if (sectionTitle && sectionTitle.tagName === "H3")
      sectionTitle.textContent = title;

    this.container.innerHTML = sugerencias
      .map((item) => {
        const score = (item.score_relevancia || 0) * 100;
        let badgeColor = score > 80 ? "#10b981" : "#8b5cf6";
        const imgUrl = item.imagenUrl || this.FALLBACK_IMG;

        const calTag =
          item.calorias > 0
            ? `<span style="font-size: 11px; color: var(--text-secondary);"><i class="fa-solid fa-leaf"></i> ${item.calorias} kcal</span>`
            : "";

        const typeTag =
          item.tipo === "Cafeteria"
            ? `<span style="font-size: 10px; background: rgba(59, 130, 246, 0.1); color: #3b82f6; padding: 2px 6px; border-radius: 4px; margin-left: 5px;">Oficial</span>`
            : `<span style="font-size: 10px; background: rgba(245, 158, 11, 0.1); color: #f59e0b; padding: 2px 6px; border-radius: 4px; margin-left: 5px;">Market</span>`;

        return `
        <div class="tc-card" style="display: flex; gap: 15px; align-items: center; padding: 15px; border: 1px solid rgba(139, 92, 246, 0.2); position: relative; overflow: hidden;">
          <div class="match-badge" style="background: ${badgeColor}">${Math.round(score)}% Match</div>
          <img src="${imgUrl}" style="width: 70px; height: 70px; object-fit: cover; border-radius: 12px;" onerror="this.src='${this.FALLBACK_IMG}';">
          <div style="flex-grow: 1;">
            <div style="display: flex; align-items: center; margin-bottom: 4px;">
                <h4 style="margin: 0; font-size: 15px;">${item.nombre_producto}</h4>
                ${typeTag}
            </div>
            <div style="display: flex; gap: 10px; align-items: center;">
                <p style="margin: 0; font-size: 16px; font-weight: 900; color: var(--accent);">$${Number(item.precio).toFixed(2)}</p>
                ${calTag}
            </div>
          </div>
          <button class="tc-btn-main" onclick="IaController.buyItem('${item.producto_base_id}')" style="width: 40px; height: 40px; padding: 0; border-radius: 50%;">
            <i class="fa-solid fa-cart-plus"></i>
          </button>
        </div>`;
      })
      .join("");
  },

  renderLoading() {
    this.container.innerHTML = `<div style="text-align: center; padding: 30px;"><i class="fa-solid fa-brain fa-bounce" style="font-size: 30px; color: var(--accent);"></i><p style="font-size: 13px; margin-top: 10px; opacity: 0.6;">Koi está pensando...</p></div>`;
  },

  renderError(msg) {
    this.container.innerHTML = `<p style="text-align: center; color: var(--error); padding: 20px;">${msg}</p>`;
  },

  // --- NUEVA LÓGICA DE CARRITO INTEGRADA ---
  async buyItem(id) {
    const user = sessionManager.getUser();
    if (!user) {
      toast.info("Debes iniciar sesión para comprar");
      return;
    }

    // Buscamos el producto en nuestras sugerencias actuales para obtener sus datos
    const producto = this.currentSuggestions.find(
      (p) => p.producto_base_id === id,
    );
    if (!producto) return;

    const cartKey = `cart_${user.email}`;
    let cart = JSON.parse(localStorage.getItem(cartKey)) || [];

    const index = cart.findIndex((item) => item.productId === id);

    // Validación de stock
    const cantidadActual = index > -1 ? cart[index].cantidad : 0;
    // Si la IA no trae el stock, usamos uno por defecto o consultamos,
    // pero aquí asumimos que viene del backend de IA
    const stockDisponible = producto.stock || 99;

    if (cantidadActual >= stockDisponible) {
      toast.warning(`¡Ups! Solo nos quedan ${stockDisponible} unidades.`);
      return;
    }

    if (index > -1) {
      cart[index].cantidad += 1;
    } else {
      cart.push({
        productId: id,
        nombre: producto.nombre_producto,
        precio: producto.precio,
        imagenUrl: producto.imagenUrl,
        cantidad: 1,
        stock: stockDisponible,
      });
    }

    // Guardado Local
    localStorage.setItem(cartKey, JSON.stringify(cart));

    // Disparar evento para que los contadores de la interfaz se actualicen
    window.dispatchEvent(new Event("cart-updated"));
    toast.success("¡Agregado a tu orden!");

    // Sincronización con el Servidor
    try {
      const total = cart.reduce((acc, i) => acc + i.precio * i.cantidad, 0);
      await apiService.orders.saveCart(cart, total);
    } catch (error) {
      console.error("Error al sincronizar con el servidor:", error);
    }
  },
};

window.IaController = IaController;
