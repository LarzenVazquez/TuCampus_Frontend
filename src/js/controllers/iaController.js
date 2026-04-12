import { apiService } from "../../services/apiServices.js";
import { toast } from "../toast.js";

export const IaController = {
  container: null,
  form: null,
  input: null,
  statusBadge: null,
  debounceTimer: null, // Propiedad para el control de tiempo

  async init() {
    this.container = document.getElementById("recomendaciones-container");
    this.form = document.getElementById("neurona-form");
    this.input = document.getElementById("neurona-input");
    this.statusBadge = document.getElementById("ia-status-badge");

    if (!this.container || !this.form) return;

    // Escuchador para el envío manual (Botón Enter o Click en flecha)
    this.form.addEventListener("submit", (e) => this.handleSearch(e));

    // Lógica de Debounce para búsqueda en tiempo real
    this.input.addEventListener("input", (e) => {
      clearTimeout(this.debounceTimer);
      const query = e.target.value.trim();

      if (query.length > 2) {
        this.debounceTimer = setTimeout(() => {
          // Llamamos a la misma lógica de búsqueda pero sin resetear el input
          this.executeLiveSearch(query);
        }, 500);
      }
    });

    this.loadStatus();
    this.loadRecommendations();
  },

  // Nueva función para búsqueda "en vivo" (sin bloquear el input)
  async executeLiveSearch(prompt) {
    try {
      const data = await apiService.ia.ask(prompt);
      if (data.sugerencias && data.sugerencias.length > 0) {
        this.renderCards(data.sugerencias, true);
      }
    } catch (error) {
      console.error("Error en búsqueda en vivo:", error);
    }
  },

  async loadStatus() {
    try {
      const { datos } = await apiService.ia.getStatus();
      if (this.statusBadge && datos.ultimaActualizacion) {
        const fecha = new Date(datos.ultimaActualizacion);
        const ahora = new Date();
        const diffMinutos = Math.floor((ahora - fecha) / 60000);

        let textoTime =
          diffMinutos < 1 ? "hace un momento" : `hace ${diffMinutos} min`;
        if (diffMinutos >= 60)
          textoTime = `a las ${fecha.getHours()}:${fecha.getMinutes().toString().padStart(2, "0")}`;

        this.statusBadge.innerHTML = `<i class="fa-solid fa-clock-rotate-left"></i> Actualizado ${textoTime}`;
      }
    } catch (error) {
      console.warn("No se pudo obtener el status de la IA");
    }
  },

  async loadRecommendations() {
    this.renderLoading();
    try {
      const data = await apiService.ia.getQuickBuy();
      this.renderCards(data.sugerencias || []);
    } catch (error) {
      this.renderError("No pude conectar con el cerebro de la IA.");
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
      this.input.disabled = true;

      const data = await apiService.ia.ask(prompt);

      if (data.sugerencias && data.sugerencias.length > 0) {
        this.renderCards(data.sugerencias, true);
        toast.success("¡Análisis completado!");
      } else {
        this.container.innerHTML = `
          <div style="text-align: center; padding: 40px; opacity: 0.7;">
            <i class="fa-solid fa-face-frown" style="font-size: 40px; margin-bottom: 10px;"></i>
            <p>Lo siento, no encontré nada que se ajuste a ese presupuesto o antojo.</p>
          </div>`;
      }
    } catch (error) {
      toast.error("Error al procesar tu antojo");
    } finally {
      btn.innerHTML = originalIcon;
      btn.disabled = false;
      this.input.disabled = false;
      // No reseteamos el input para que el usuario vea qué buscó
    }
  },

  renderCards(sugerencias, isSearch = false) {
    if (sugerencias.length === 0) {
      this.container.innerHTML =
        '<p style="text-align: center; padding: 20px;">No hay productos disponibles.</p>';
      return;
    }

    const title = isSearch
      ? "✨ Sugerencias para tu antojo"
      : "🔥 Tendencias de esta hora";
    const sectionTitle = this.container.previousElementSibling;
    if (sectionTitle && sectionTitle.tagName === "H3") {
      sectionTitle.textContent = title;
    }

    this.container.innerHTML = sugerencias
      .map((item) => {
        const matchScore =
          parseFloat(item.match) ||
          (item.score_relevancia ? item.score_relevancia * 100 : 0);
        let badgeColor = "linear-gradient(45deg, #8b5cf6, #d946ef)";
        if (matchScore > 90) badgeColor = "#10b981";
        if (matchScore < 75) badgeColor = "#f59e0b";

        return `
        <div class="tc-card" style="display: flex; gap: 15px; align-items: center; padding: 15px; position: relative; border: 1px solid rgba(139, 92, 246, 0.2);">
          <div class="match-badge" style="background: ${badgeColor}">${Math.round(matchScore)}% Match</div>
          <img src="${item.imagenUrl || "https://images.unsplash.com/photo-1509042239860-f550ce710b93"}" 
               style="width: 70px; height: 70px; object-fit: cover; border-radius: 12px;" 
               onerror="this.src='https://via.placeholder.com/70?text=Food'">
          <div style="flex-grow: 1;">
            <h4 style="margin: 0; font-size: 16px;">${item.nombre_producto || item.producto}</h4>
            <p style="margin: 5px 0; font-size: 12px; color: var(--text-secondary);">${item.categoria}</p>
            <p style="margin: 0; font-size: 15px; font-weight: 900; color: var(--accent);">$${Number(item.precio).toFixed(2)}</p>
          </div>
          <button class="tc-btn-main" onclick="IaController.buyItem('${item._id || item.id}')" style="width: 40px; height: 40px; padding: 0; border-radius: 10px;">
            <i class="fa-solid fa-cart-plus"></i>
          </button>
        </div>`;
      })
      .join("");
  },

  renderLoading() {
    this.container.innerHTML = `
      <div style="text-align: center; padding: 40px;">
        <i class="fa-solid fa-brain fa-bounce" style="font-size: 40px; color: var(--accent); margin-bottom: 15px;"></i>
        <p style="color: var(--text-secondary);">La Neurona está analizando...</p>
      </div>`;
  },

  renderError(msg) {
    this.container.innerHTML = `<p style="text-align: center; color: var(--error); padding: 20px;">${msg}</p>`;
  },

  async buyItem(id) {
    try {
      await apiService.ia.registerFeedback(id, "venta");
      toast.success("¡Agregado al carrito!");
    } catch (error) {
      console.error("Error al registrar feedback");
    }
  },
};

window.IaController = IaController;
