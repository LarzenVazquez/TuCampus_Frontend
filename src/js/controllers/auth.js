import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../sessionManager.js";
import { toast } from "../toast";

document.addEventListener("DOMContentLoaded", () => {
  // --- SECCIÓN: INICIO DE SESIÓN (LOGIN) ---
  const loginForm = document.getElementById("login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const email = document.getElementById("login-email").value;
      const password = document.getElementById("login-password").value;
      const btn = document.getElementById("btn-login-submit");

      try {
        btn.disabled = true;
        btn.innerHTML =
          'Validando... <i class="fa-solid fa-spinner fa-spin"></i>';

        // Petición a la API
        const { data } = await apiService.auth.login(email, password);

        // Guardar sesión (Token + Usuario de MySQL con su Rol)
        sessionManager.setSession(data.token, data.user);

        // --- LÓGICA DE REDIRECCIÓN POR SIGLAS SQL ---
        const rol = data.user.rol;

        if (rol === "A" || rol === "A_C") {
          // Admin General y Admin Cafetería al panel
          window.location.replace("/admin/index.html");
        } else if (rol === "A_V" || rol === "Al") {
          // Vendedores y Alumnos a la tienda
          window.location.replace("/store/index.html");
        } else {
          window.location.replace("/index.html");
        }
      } catch (error) {
        console.error("Error en login:", error);
        const errorMsg =
          error.response?.data?.message || "Credenciales incorrectas";

        // Usamos toast para que se vea profesional
        toast.error(errorMsg);

        // Restaurar botón
        btn.disabled = false;
        btn.innerHTML = 'Entrar <i class="fa-solid fa-right-to-bracket"></i>';
      }
    });
  }
// --- RECUPERAR CONTRASEÑA ---
  const forgotForm = document.getElementById("forgot-password-form");
  if (forgotForm) {
    forgotForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("forgot-email").value;
      const btn = document.getElementById("btn-forgot-submit");
      
      try {
        btn.disabled = true;
        btn.innerHTML = 'Enviando... <i class="fa-solid fa-spinner fa-spin"></i>';
        await apiService.auth.forgotPassword(email);
        toast.success("Si el correo existe, recibirás un enlace de recuperación.");
        setTimeout(() => window.location.href = "/index.html", 2000);
      } catch (error) {
        toast.error("Error al solicitar el enlace.");
        btn.disabled = false;
        btn.innerHTML = 'Enviar Enlace';
      }
    });
  }

  // --- RESTAURAR CONTRASEÑA ---
  const resetForm = document.getElementById("reset-password-form");
  if (resetForm) {
    resetForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const password = document.getElementById("reset-password").value;
      const confirm = document.getElementById("reset-confirm").value;
      const btn = document.getElementById("btn-reset-submit");

      // El token viene en la URL (ej. /auth/reset-password.html?token=12345)
      const urlParams = new URLSearchParams(window.location.search);
      const token = urlParams.get("token");

      if (password !== confirm) return toast.warning("Las contraseñas no coinciden");
      if (!token) return toast.error("Token de recuperación inválido.");

      try {
        btn.disabled = true;
        btn.innerHTML = 'Guardando... <i class="fa-solid fa-spinner fa-spin"></i>';
        await apiService.auth.resetPassword(token, password); // Larzen tendrá que encriptar esto en backend
        toast.success("¡Contraseña actualizada con éxito!");
        setTimeout(() => window.location.href = "/index.html", 2000);
      } catch (error) {
        toast.error("El enlace expiró o es inválido.");
        btn.disabled = false;
        btn.innerHTML = 'Guardar Contraseña';
      }
    });
  }
  // --- SECCIÓN: REGISTRO DE USUARIOS ---
  const registerForm = document.getElementById("register-form");
  if (registerForm) {
    registerForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const nombre = document.getElementById("reg-nombre").value;
      const email = document.getElementById("reg-email").value;
      const password = document.getElementById("reg-password").value;
      const confirm = document.getElementById("reg-confirm").value;
      const btn = document.getElementById("btn-register-submit");

      if (password !== confirm) {
        return toast.warning("Las contraseñas no coinciden");
      }

      try {
        btn.disabled = true;
        btn.innerHTML =
          'Creando cuenta... <i class="fa-solid fa-spinner fa-spin"></i>';

        // Extraer matrícula automáticamente (Lógica de Roles)
        const matriculaExtraida = email.split("@")[0];

        await apiService.auth.register({
          nombre,
          email,
          password,
          matricula: matriculaExtraida,
        });

        toast.success("¡Registro exitoso! Tu cuenta inicia como Alumno (Al).");

        // Pequeño delay para que alcancen a leer el toast antes de redirigir
        setTimeout(() => {
          window.location.href = "/index.html";
        }, 1500);
      } catch (error) {
        console.error("Error en registro:", error);
        const errorMsg =
          error.response?.data?.message || "Error al crear la cuenta";

        toast.error(errorMsg);

        btn.disabled = false;
        btn.innerHTML = 'Crear cuenta <i class="fa-solid fa-check"></i>';
      }
    });
  }
});
