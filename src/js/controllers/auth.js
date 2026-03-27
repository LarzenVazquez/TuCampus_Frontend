import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../sessionManager.js";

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
        // Estado de carga
        btn.disabled = true;
        btn.innerHTML =
          'Validando... <i class="fa-solid fa-spinner fa-spin"></i>';

        // Petición a la API
        const { data } = await apiService.auth.login(email, password);

        // Guardar sesión en LocalStorage (Token + Objeto Usuario con su sigla)
        // data.user contiene: { id, nombre, rol: "A", email, ... }
        sessionManager.setSession(data.token, data.user);

        // --- LÓGICA DE REDIRECCIÓN POR SIGLAS ---
        const rol = data.user.rol;

        if (rol === "A" || rol === "A_C") {
          // Admins y Cafetería van al Panel Administrativo
          window.location.replace("/admin/index.html");
        } else if (rol === "A_V" || rol === "Al") {
          // Vendedores y Alumnos van a la Tienda
          window.location.replace("/store/index.html");
        } else {
          // Caso de seguridad: Rol desconocido
          window.location.replace("/index.html");
        }
      } catch (error) {
        console.error("Error en login:", error);
        const errorMsg =
          error.response?.data?.message || "Credenciales incorrectas";
        alert(errorMsg);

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

      // Validación básica de coincidencia
      if (password !== confirm) {
        return alert("Las contraseñas no coinciden");
      }

      try {
        btn.disabled = true;
        btn.innerHTML =
          'Creando cuenta... <i class="fa-solid fa-spinner fa-spin"></i>';

        // Extraer matrícula automáticamente del email (Ej: 2024556281)
        const matriculaExtraida = email.split("@")[0];

        await apiService.auth.register({
          nombre,
          email,
          password,
          matricula: matriculaExtraida,
        });

        alert(
          "¡Registro exitoso! Por seguridad, tu cuenta inicia como Alumno (Al).",
        );
        window.location.href = "/index.html"; // Regresar al login
      } catch (error) {
        console.error("Error en registro:", error);
        const errorMsg =
          error.response?.data?.message || "Error al crear la cuenta";
        alert(errorMsg);

        btn.disabled = false;
        btn.innerHTML = 'Crear cuenta <i class="fa-solid fa-check"></i>';
      }
    });
  }
});
