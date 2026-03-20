// src/js/guard.js - VERSIÓN PARA RAMA VISTAS
(function () {
  console.log("Guard en modo Prototipo activo");

  window.simularLogin = function () {
    const emailInput = document.querySelector('input[type="email"]');
    const email = emailInput ? emailInput.value.toLowerCase() : "";

    if (email.includes("admin")) {
      console.log("Redirigiendo a Panel de Administrador...");
      window.location.href = "/admin/index.html";
    } else {
      console.log("Redirigiendo a Tienda de Alumnos...");
      window.location.href = "/store/index.html";
    }
  };
})();
