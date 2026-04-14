import { apiService } from "../../services/apiservices.js";
import { toast } from "../toast.js";

export const IaController = {
  container: null,
  form: null,
  input: null,
  statusBadge: null,
  debounceTimer: null,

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
        this.renderCards(data.sugerencias, true);
      }
    } catch (error) {
      console.error("Error en búsqueda en vivo:", error);
    }
  },

  async loadRecommendations() {
    this.renderLoading();
    try {
      // Ahora usamos getResults que apunta a /ia/results
      const data = await apiService.ia.getResults();
      const sugerencias = data.sugerencias || data;
      this.renderCards(sugerencias);

      // Actualizamos el badge de status con la fecha del primer item si existe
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

    const title = isSearch ? "✨ Sugerencias" : "🔥 Tendencias Cafetería";
    const sectionTitle = this.container.previousElementSibling;
    if (sectionTitle && sectionTitle.tagName === "H3")
      sectionTitle.textContent = title;

    this.container.innerHTML = sugerencias
      .map((item) => {
        // Priorizamos score_relevancia del nuevo modelo
        const score = item.score_relevancia * 100 || 0;
        let badgeColor = score > 80 ? "#10b981" : "#8b5cf6";

        const imgUrl =
          item.imagenUrl ||
          "https://images.unsplash.com/photo-1567620985035-62a58dbbd71b?w=200&q=80";

        return `
        <div class="tc-card" style="display: flex; gap: 15px; align-items: center; padding: 15px; border: 1px solid rgba(139, 92, 246, 0.2);">
          <div class="match-badge" style="background: ${badgeColor}">${Math.round(score)}% Relevancia</div>
          <img src="${imgUrl}" style="width: 60px; height: 60px; object-fit: cover; border-radius: 10px;" onerror="this.src='${this.FALLBACK_IMG}';">
          <div style="flex-grow: 1;">
            <h4 style="margin: 0; font-size: 15px;">${item.nombre_producto}</h4>
            <p style="margin: 0; font-size: 14px; font-weight: bold; color: var(--accent);">$${Number(item.precio).toFixed(2)}</p>
          </div>
          <button class="tc-btn-main" onclick="IaController.buyItem('${item.producto_base_id}')" style="width: 35px; height: 35px; padding: 0;">
            <i class="fa-solid fa-plus"></i>
          </button>
        </div>`;
      })
      .join("");
  },

  renderLoading() {
    this.container.innerHTML = `<div style="text-align: center; padding: 30px;"><i class="fa-solid fa-brain fa-bounce" style="font-size: 30px; color: var(--accent);"></i></div>`;
  },

  renderError(msg) {
    this.container.innerHTML = `<p style="text-align: center; color: var(--error);">${msg}</p>`;
  },

  buyItem(id) {
    // Aquí conectas con tu carrito de compras de la cafetería
    toast.success("Agregado al carrito de cafetería");
    console.log("ID Producto Cafetería:", id);
  },
};

window.IaController = IaController;
