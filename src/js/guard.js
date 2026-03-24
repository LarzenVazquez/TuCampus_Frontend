(function () {
  const token = localStorage.getItem("token");
  const userData = localStorage.getItem("user");
  const path = window.location.pathname;

  // 1. Normalización de rutas para Vite
  // Detecta si estamos en la raíz (Login), en index.html o en la carpeta auth
  const isRoot = path === "/" || path.endsWith("/index.html") || path === "";
  const isAuthFolder = path.includes("/auth/");
  const isLoginPage =
    isRoot &&
    !path.includes("/store/") &&
    !path.includes("/admin/") &&
    !path.includes("/perfil/");

  const isPublicPage = isLoginPage || isAuthFolder;

  // 2. Escenario: No hay sesión activa
  if (!token || !userData) {
    if (!isPublicPage) {
      console.warn("Acceso restringido. Redirigiendo a Login.");
      window.location.replace("/index.html");
    }
    return;
  }

  // 3. Escenario: Sesión activa
  try {
    const user = JSON.parse(userData);
    const userRole = String(user.rol).toLowerCase();

    // Si el usuario ya está logueado e intenta ir al Login o Registro
    if (isPublicPage) {
      const destination =
        userRole === "admin" ? "/admin/index.html" : "/store/index.html";
      window.location.replace(destination);
      return;
    }

    // 4. Protección de rutas administrativas
    // Si la ruta contiene /admin/ y el usuario no es administrador, lo expulsa a la tienda
    if (path.includes("/admin/") && userRole !== "admin") {
      console.error("Permisos insuficientes para el área administrativa.");
      window.location.replace("/store/index.html");
    }
  } catch (error) {
    console.error("Error al validar sesión. Limpiando datos.");
    localStorage.clear();
    window.location.replace("/index.html");
  }
})();
