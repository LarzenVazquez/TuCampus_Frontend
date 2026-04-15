import { apiService } from "../../services/apiservices.js";
import { sessionManager } from "../sessionManager.js";
import { toast } from "../toast";

// Función para mostrar/ocultar contraseñas en el Login y Registro
window.togglePassword = (inputId, btn) => {
  const input = document.getElementById(inputId);
  const icon = btn.querySelector('i');
  
  if (input.type === 'password') {
    input.type = 'text';
    icon.classList.remove('fa-eye');
    icon.classList.add('fa-eye-slash'); // Ojito tachado
  } else {
    input.type = 'password';
    icon.classList.remove('fa-eye-slash');
    icon.classList.add('fa-eye'); // Ojito normal
  }
};

document.addEventListener("DOMContentLoaded", () => {
  
  // --- 1. INICIO DE SESIÓN (LOGIN) ---
const loginForm = document.getElementById("login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const email = document.getElementById("login-email").value;
      const password = document.getElementById("login-password").value;
      const btn = document.getElementById("btn-login-submit");

      //  1. Validar Captcha localmente antes de hacer nada más
      const captchaToken = grecaptcha.getResponse();
      if (!captchaToken) {
        return toast.warning("Por favor, verifica que no eres un robot.");
      }

      try {
        btn.disabled = true;
        btn.innerHTML = 'Validando... <i class="fa-solid fa-spinner fa-spin"></i>';

        //  2. Pasamos el token extra (captchaToken) a tu apiService
        const { data } = await apiService.auth.login(email, password, captchaToken);
        sessionManager.setSession(data.token, data.user);

        const rol = data.user.rol;
        if (rol === "A" || rol === "A_C") {
          window.location.replace("/admin/index.html");
        } else if (rol === "A_V" || rol === "Al") {
          window.location.replace("/store/index.html");
        } else {
          window.location.replace("/index.html");
        }
      } catch (error) {
        console.error("Error en login:", error);
        // Si el correo no está verificado, el backend mandará el mensaje (403 Forbidden)
        const errorMsg = error.response?.data?.message || "Credenciales incorrectas";
        toast.error(errorMsg);

        btn.disabled = false;
        btn.innerHTML = 'Entrar <i class="fa-solid fa-right-to-bracket"></i>';
        
        //3. Limpiar la palomita del Captcha para que puedan volver a intentar
        if (typeof grecaptcha !== "undefined") {
          grecaptcha.reset(); 
        }
      }
    });
  }

  // --- 2. RECUPERAR CONTRASEÑA ---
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
        btn.innerHTML = 'Enviar enlace <i class="fa-solid fa-paper-plane"></i>';
      }
    });
  }

  // --- 3. RESTAURAR CONTRASEÑA ---
  const resetForm = document.getElementById("reset-password-form");
  if (resetForm) {
    resetForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const password = document.getElementById("reset-password").value;
      const confirm = document.getElementById("reset-confirm").value;
      const btn = document.getElementById("btn-reset-submit");

      const urlParams = new URLSearchParams(window.location.search);
      const token = urlParams.get("token");

      if (password !== confirm) return toast.warning("Las contraseñas no coinciden");
      if (!token) return toast.error("Token de recuperación inválido.");

      try {
        btn.disabled = true;
        btn.innerHTML = 'Guardando... <i class="fa-solid fa-spinner fa-spin"></i>';
        await apiService.auth.resetPassword(token, password); 
        toast.success("¡Contraseña actualizada con éxito!");
        setTimeout(() => window.location.href = "/index.html", 2000);
      } catch (error) {
        toast.error("El enlace expiró o es inválido.");
        btn.disabled = false;
        btn.innerHTML = 'ACTUALIZAR Y ENTRAR <i class="fa-solid fa-circle-check"></i>';
      }
    });
  }

  // --- 4. REGISTRO DE USUARIOS ---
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
        btn.innerHTML = 'Creando cuenta... <i class="fa-solid fa-spinner fa-spin"></i>';

        const matriculaExtraida = email.split("@")[0];

        await apiService.auth.register({
          nombre,
          email,
          password,
          matricula: matriculaExtraida,
        });

        // Modificamos el mensaje para avisar de la verificación
        toast.success("¡Registro exitoso! Revisa tu bandeja de entrada para verificar tu cuenta.");

        setTimeout(() => {
          window.location.href = "/index.html";
        }, 2500); // Le damos un segundito más para que lea el mensaje
      } catch (error) {
        console.error("Error en registro:", error);
        const errorMsg = error.response?.data?.message || "Error al crear la cuenta";
        toast.error(errorMsg);

        btn.disabled = false;
        btn.innerHTML = 'Crear cuenta <i class="fa-solid fa-check"></i>';
      }
    });
  }

  // --- 5. VERIFICACIÓN AUTOMÁTICA DE CORREO ---
  // Este bloque detecta si el alumno entró al link "verify-email.html" de su correo
  if (window.location.pathname.includes('verify-email.html')) {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get("token");

    const statusTitle = document.getElementById("status-title");
    const statusMessage = document.getElementById("status-message");
    const statusIcon = document.getElementById("status-icon");
    const btnLogin = document.getElementById("btn-login");

    if (!token) {
      statusIcon.innerHTML = '<i class="fa-solid fa-circle-exclamation" style="font-size: 2rem; color: var(--error);"></i>';
      statusIcon.style.background = 'rgba(239, 68, 68, 0.1)';
      statusIcon.style.borderColor = 'rgba(239, 68, 68, 0.2)';
      statusTitle.textContent = "Enlace inválido";
      statusMessage.textContent = "No se encontró ningún token de verificación. Asegúrate de copiar el enlace completo.";
      btnLogin.style.display = "block";
      btnLogin.style.background = "var(--bg-secondary)";
      btnLogin.style.color = "var(--text-primary)";
      btnLogin.style.border = "1px solid var(--border)";
      return;
    }

    // Llama al backend automáticamente
    apiService.auth.verifyEmail(token)
      .then((response) => {
        statusIcon.innerHTML = '<i class="fa-solid fa-check" style="font-size: 2rem; color: var(--success);"></i>';
        statusIcon.style.background = 'rgba(16, 185, 129, 0.1)';
        statusIcon.style.borderColor = 'rgba(16, 185, 129, 0.2)';
        statusTitle.textContent = "¡Cuenta Verificada!";
        statusMessage.textContent = "Tu correo ha sido validado correctamente. Ya puedes acceder a la plataforma.";
        btnLogin.style.display = "block";
      })
      .catch((error) => {
        statusIcon.innerHTML = '<i class="fa-solid fa-triangle-exclamation" style="font-size: 2rem; color: #f59e0b;"></i>';
        statusIcon.style.background = 'rgba(245, 158, 11, 0.1)';
        statusIcon.style.borderColor = 'rgba(245, 158, 11, 0.2)';
        statusTitle.textContent = "El enlace expiró";
        statusMessage.textContent = "Este enlace de verificación ya fue usado o caducó. Intenta iniciar sesión de nuevo.";
        btnLogin.style.display = "block";
        btnLogin.style.background = "var(--bg-secondary)";
        btnLogin.style.color = "var(--text-primary)";
        btnLogin.style.border = "1px solid var(--border)";
      });
  }

});