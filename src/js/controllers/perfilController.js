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
// Abrir y cerrar el modal
window.abrirModalPassword = () => {
  document.getElementById("modal-password").style.display = "flex";
};

window.cerrarModalPassword = () => {
  document.getElementById("modal-password").style.display = "none";
  document.getElementById("form-change-password").reset(); // Limpia los campos
};

// Función para mostrar/ocultar contraseñas
window.togglePassword = (inputId, btn) => {
  const input = document.getElementById(inputId);
  const icon = btn.querySelector('i');
  
  if (input.type === 'password') {
    input.type = 'text';
    icon.classList.remove('fa-eye');
    icon.classList.add('fa-eye-slash'); // Cambia al ícono de ojito tachado
  } else {
    input.type = 'password';
    icon.classList.remove('fa-eye-slash');
    icon.classList.add('fa-eye'); // Regresa al ojito normal
  }
};

// Manejar el formulario
document.getElementById("form-change-password")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  
  const current = document.getElementById("current-password").value;
  const newPass = document.getElementById("new-password").value;
  const confirmPass = document.getElementById("confirm-password").value;

  // Validaciones locales
  if (newPass !== confirmPass) {
    return toast.error("Las contraseñas nuevas no coinciden.");
  }
  if (newPass.length < 8) {
    return toast.error("La nueva contraseña debe tener al menos 8 caracteres.");
  }

  const btn = document.getElementById("btn-submit-password");
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Guardando...';

  try {
    // Llamada a la API encriptada
    await apiService.auth.changePassword(current, newPass);
    toast.success("¡Tu contraseña ha sido actualizada con éxito!");
    cerrarModalPassword();
  } catch (error) {
    toast.error(error.response?.data?.message || "Error al actualizar la contraseña");
  } finally {
    btn.disabled = false;
    btn.innerHTML = 'Actualizar Contraseña';
  }
});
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
