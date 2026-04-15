import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../sessionManager.js";
import { toast } from "../toast.js";

document.addEventListener("DOMContentLoaded", async () => {
  const urlParams = new URLSearchParams(window.location.search);
  const productId = urlParams.get("id");

  if (!productId) {
    toast.error("Artículo no encontrado");
    setTimeout(() => window.location.href = "/marketplace/index.html", 2000);
    return;
  }

  try {
    const response = await apiService.market.getAll(); 
    const articulo = response.find(p => p._id === productId);

    if (!articulo) throw new Error("El artículo no existe");

    // Llenar datos con la estructura de MongoDB
    document.getElementById("mkt-title").textContent = articulo.titulo; 
    document.getElementById("mkt-price").textContent = `$${articulo.precio.toFixed(2)}`;
    document.getElementById("mkt-desc").textContent = articulo.descripcion || "Sin descripción adicional.";
    document.getElementById("mkt-category").textContent = `🏷️ ${articulo.categoria}`;
    
    // Estado del artículo
    const statusSpan = document.getElementById("mkt-status");
    if (articulo.estatus === "activo") { 
      statusSpan.textContent = "Disponible";
    } else {
      statusSpan.textContent = "Vendido / No disponible";
      statusSpan.style.background = "rgba(255, 68, 68, 0.1)";
      statusSpan.style.color = "#ff4444";
      document.getElementById("btn-contact-seller").disabled = true;
      document.getElementById("btn-contact-seller").style.opacity = "0.5";
    }

    // Cargar la imagen (es un Array en tu base de datos)
    const imgEl = document.getElementById("mkt-img");
    const iconEl = document.getElementById("mkt-icon");
    if (articulo.imagenes && articulo.imagenes.length > 0) {
      imgEl.src = articulo.imagenes[0]; // Tomamos la primera foto del array
      imgEl.style.display = "block";
      iconEl.style.display = "none";
    } else {
      iconEl.className = "fa-solid fa-box-open"; // Icono por si no subieron foto
    }

    // Botón de contacto
    document.getElementById("btn-contact-seller").addEventListener("click", () => {
      const user = sessionManager.getUser();
      if (!user) return toast.info("Debes iniciar sesión para contactar al vendedor.");
   
      window.location.href = `/marketplace/chat.html?vendedor_id=${articulo.vendedorId}&producto_id=${articulo._id}`;
    });

  } catch (error) {
    console.error("Error cargando artículo del marketplace:", error);
    toast.error("Hubo un problema al cargar el artículo.");
  }
});