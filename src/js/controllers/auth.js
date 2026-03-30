import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../sessionManager.js";
import { toast } from "../toast";

document.addEventListener("DOMContentLoaded", () => {
  // --- LÓGICA DE LOGIN ---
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
        const { data } = await apiService.auth.login(email, password);
        sessionManager.setSession(data.token, data.user);
        window.location.replace(
          data.user.rol === "admin" ? "/admin/index.html" : "/store/index.html",
        );
      } catch (error) {
        toast.error(error.response?.data?.message || "Error al iniciar sesión");
        btn.disabled = false;
        btn.innerHTML = 'Entrar <i class="fa-solid fa-right-to-bracket"></i>';
      }
    });
  }

  // --- LÓGICA DE REGISTRO ---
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

        await apiService.auth.register({
          nombre,
          email,
          password,
          matricula: email.split("@")[0], // Extrae matrícula del correo
        });

        toast.success("Registro exitoso. Ahora puedes iniciar sesión.");
        window.location.href = "/index.html";
      } catch (error) {
        toast.error(error.response?.data?.message || "Error al registrarse");
        btn.disabled = false;
        btn.innerHTML = 'Crear cuenta <i class="fa-solid fa-check"></i>';
      }
    });
  }
});
