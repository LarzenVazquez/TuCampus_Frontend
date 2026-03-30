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
