import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../sessionManager.js";

document.addEventListener("DOMContentLoaded", async () => {
  const user = sessionManager.getUser();

  // Redirección de seguridad si no hay sesión activa
  if (!user) {
    window.location.replace("/index.html");
    return;
  }

  // 1. Renderizado inmediato desde LocalStorage para evitar parpadeos en blanco
  renderUserData(user);

  // 2. Sincronización con el servidor para obtener datos actualizados (p.ej. si cambió su rol o foto)
  try {
    const response = await apiService.auth.getProfile();
    if (response && response.data) {
      // Actualizamos la sesión local con los datos frescos del servidor
      sessionManager.setSession(sessionManager.getToken(), response.data);
      renderUserData(response.data);
    }
  } catch (error) {
    console.error("Error al sincronizar perfil con el servidor:", error);
  }

  // 3. Manejo del cierre de sesión (Logout)
  const logoutBtn = document.getElementById("btn-logout");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      if (confirm("¿Seguro que quieres cerrar sesion?")) {
        // El apiService.auth.logout ya debe encargarse de limpiar storage y redirigir
        await apiService.auth.logout();
      }
    });
  }
});

/**
 * Pinta la información del usuario en los elementos correspondientes del DOM
 */
function renderUserData(user) {
  const nameDisplay = document.getElementById("user-name-display");
  const emailDisplay = document.getElementById("user-email-display");
  const avatarContainer = document.getElementById("user-avatar-container");
  const roleDisplay = document.getElementById("user-role-display");

  if (nameDisplay) nameDisplay.textContent = user.nombre;
  if (emailDisplay) emailDisplay.textContent = user.email;

  // Opcional: Mostrar el nombre completo del rol según la sigla
  if (roleDisplay) {
    const roles = {
      A: "Administrador",
      A_C: "Cafeteria",
      A_V: "Vendedor",
      Al: "Alumno",
    };
    roleDisplay.textContent = roles[user.rol] || "Usuario";
  }

  if (avatarContainer && user.fotoUrl) {
    avatarContainer.innerHTML = `
            <img src="${user.fotoUrl}" 
                 alt="Foto de perfil" 
                 style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;">
        `;
  }
}

/**
 * Lógica para la carga de archivos de imagen de perfil
 * Se expone a window para ser llamada desde un onclick en el HTML
 */
window.subirFoto = () => {
  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = "image/*";

  fileInput.onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const nameDisplay = document.getElementById("user-name-display");
    const originalName = nameDisplay ? nameDisplay.textContent : "";

    try {
      if (nameDisplay) nameDisplay.textContent = "Subiendo archivo...";

      // Llamada al endpoint de carga de archivos
      const response = await apiService.auth.uploadIdentityFile(file);

      // Obtenemos el usuario actual para no perder otros campos al actualizar la foto
      const currentUser = sessionManager.getUser();
      const nuevaFotoUrl = response.url || response.data?.url;

      if (nuevaFotoUrl) {
        currentUser.fotoUrl = nuevaFotoUrl;

        // Persistencia de los nuevos datos
        sessionManager.setSession(sessionManager.getToken(), currentUser);
        renderUserData(currentUser);
        alert("Foto actualizada correctamente.");
      }
    } catch (error) {
      console.error("Error al procesar la imagen:", error);
      alert("No se pudo completar la carga de la imagen.");
    } finally {
      if (nameDisplay)
        nameDisplay.textContent =
          sessionManager.getUser().nombre || originalName;
    }
  };

  fileInput.click();
};
