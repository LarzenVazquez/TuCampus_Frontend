import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../sessionManager.js";
import { toast } from "../toast.js";

document.addEventListener("DOMContentLoaded", async () => {
  const user = sessionManager.getUser();

  if (!user) {
    window.location.replace("/index.html");
    return;
  }

  // 1. Renderizar datos iniciales desde LocalStorage (para rapidez)
  renderUserData(user);

  // 2. Opcional: Actualizar datos desde el servidor para estar sincronizados
  try {
    const response = await apiService.auth.getProfile();
    if (response.data) {
      sessionManager.setSession(sessionManager.getToken(), response.data);
      renderUserData(response.data);
    }
  } catch (error) {
    console.error("Error al actualizar perfil:", error);
  }

  // 3. Configurar evento de Logout
  const logoutBtn = document.getElementById("btn-logout");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      if (confirm("¿Seguro que quieres cerrar sesión?")) {
        // Usamos el logout de apiService que ya limpia localstorage y redirige
        await apiService.auth.logout();
      }
    });
  }
});

// Función para pintar los datos en el HTML
function renderUserData(user) {
  const nameDisplay = document.getElementById("user-name-display");
  const emailDisplay = document.getElementById("user-email-display");
  const avatarContainer = document.getElementById("user-avatar-container");

  if (nameDisplay) nameDisplay.textContent = user.nombre;
  if (emailDisplay) emailDisplay.textContent = user.email;

  if (avatarContainer && user.fotoUrl) {
    avatarContainer.innerHTML = `<img src="${user.fotoUrl}" alt="Profile" style="width:100%; height:100%; object-fit:cover;">`;
  }
}

// 4. Lógica para subir foto
window.subirFoto = () => {
  // Creamos un input de archivo invisible
  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = "image/*";

  fileInput.onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      // Mostrar estado de carga (opcional)
      const nameDisplay = document.getElementById("user-name-display");
      const originalText = nameDisplay.textContent;
      nameDisplay.textContent = "Subiendo imagen...";

      // Llamada a la API que ya tienes configurada
      const response = await apiService.auth.uploadIdentityFile(file);

      // Suponiendo que la API devuelve la nueva URL de la imagen
      const user = sessionManager.getUser();
      user.fotoUrl = response.url || response.data?.url;

      // Actualizar persistencia y vista
      sessionManager.setSession(sessionManager.getToken(), user);
      renderUserData(user);

      toast.success("¡Foto actualizada con éxito!");
    } catch (error) {
      console.error("Error al subir foto:", error);
      toast.error("No se pudo subir la imagen. Inténtalo de nuevo.");
    } finally {
      const nameDisplay = document.getElementById("user-name-display");
      nameDisplay.textContent = sessionManager.getUser().nombre;
    }
  };

  fileInput.click();
};
