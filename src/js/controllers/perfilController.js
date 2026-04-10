import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../sessionManager.js";
import { toast } from "../toast.js";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

document.addEventListener("DOMContentLoaded", async () => {
  const user = sessionManager.getUser();

  // Redirección de seguridad si no hay sesión activa
  if (!user) {
    window.location.replace("/index.html");
    return;
  }

  // 1. Renderizado inmediato desde LocalStorage para evitar parpadeos
  renderUserData(user);

  // 2. Sincronización con el servidor para obtener datos actualizados
  try {
    const response = await apiService.auth.getProfile();
    if (response && response.data) {
      // Actualizamos la sesión local con los datos frescos del servidor (MySQL)
      sessionManager.setSession(sessionManager.getToken(), response.data);
      renderUserData(response.data);
    }
  } catch (error) {
    console.error("Error al sincronizar perfil con el servidor:", error);
  }

  // 3. Manejo del cierre de sesión (Logout)
  const logoutBtn = document.getElementById("btn-logout");

  if (logoutBtn) {
    // Usamos onclick o addEventListener, pero asegúrate de que sea ASYNC
    logoutBtn.addEventListener("click", async (e) => {
      e.preventDefault();

      // Lanzamos SweetAlert2
      const result = await Swal.fire({
        title: "¿Cerrar sesión?",
        text: "Tendrás que volver a ingresar para realizar pedidos.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Sí, salir",
        cancelButtonText: "Cancelar",
        confirmButtonColor: "#ff4d4d",
        cancelButtonColor: "#3085d6",
        background: "#1a1a1a",
        color: "#ffffff",
      });

      // Si el usuario confirmó en el modal bonito
      if (result.isConfirmed) {
        try {
          toast.info("Cerrando sesión...");

          // ESTO ES LO QUE LLAMA A LA API (Si el sessionManager está bien importado)
          await sessionManager.logout();

          toast.success("¡Adiós!");

          setTimeout(() => {
            window.location.replace("/index.html");
          }, 800);
        } catch (error) {
          console.error("Error en logout:", error);
          // Salida de emergencia
          localStorage.clear();
          window.location.replace("/index.html");
        }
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

  // Mapeo de siglas según tu base de datos SQL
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

      // Llamada al endpoint de carga de archivos en el backend
      const response = await apiService.auth.uploadIdentityFile(file);

      // Obtenemos el usuario actual para actualizar solo el campo de la foto
      const currentUser = sessionManager.getUser();
      const nuevaFotoUrl = response.url || response.data?.url;

      if (nuevaFotoUrl) {
        currentUser.fotoUrl = nuevaFotoUrl;

        // Persistencia de los nuevos datos en LocalStorage y actualización de vista
        sessionManager.setSession(sessionManager.getToken(), currentUser);
        renderUserData(currentUser);

        toast.success("¡Foto actualizada con éxito!");
      }
    } catch (error) {
      console.error("Error al subir foto:", error);
      toast.error("No se pudo subir la imagen. Inténtalo de nuevo.");
    } finally {
      // Restaurar el nombre del usuario en la interfaz
      if (nameDisplay) {
        const userNow = sessionManager.getUser();
        nameDisplay.textContent = userNow ? userNow.nombre : originalName;
      }
    }
  };

  fileInput.click();
};
