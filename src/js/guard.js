(function () {
  const token = localStorage.getItem("token");
  const userData = localStorage.getItem("user");
  const path = window.location.pathname;

  // 1. Normalizacion de rutas para Vite
  const isRoot = path === "/" || path.endsWith("/index.html") || path === "";
  const isAuthFolder = path.includes("/auth/");
  const isLoginPage =
    isRoot &&
    !path.includes("/store/") &&
    !path.includes("/admin/") &&
    !path.includes("/perfil/");
  const isPublicPage = isLoginPage || isAuthFolder;

  // 2. Escenario: No hay sesion activa
  if (!token || !userData) {
    if (!isPublicPage) {
      console.warn("Acceso restringido. Redirigiendo al Login.");
      window.location.replace("/index.html");
    }
    return;
  }

  // 3. Escenario: Sesion activa
  try {
    const user = JSON.parse(userData);
    const rol = user.rol; // Valores esperados: 'A', 'A_C', 'A_V', 'Al'

    // Definimos quien tiene permiso de entrar a la carpeta /admin/
    const tienePermisoAdmin = rol === "A" || rol === "A_C";

    // Si el usuario ya esta logueado e intenta ir al Login o Registro
    if (isPublicPage) {
      const destination = tienePermisoAdmin
        ? "/admin/index.html"
        : "/store/index.html";
      window.location.replace(destination);
      return;
    }

    // 4. Proteccion estricta de rutas administrativas
    // Si intenta entrar a /admin/ y NO es Admin General (A) ni Admin Cafeteria (A_C)
    if (path.includes("/admin/") && !tienePermisoAdmin) {
      console.error("Permisos insuficientes para el area administrativa.");
      window.location.replace("/store/index.html");
    }

    // 5. Proteccion de la tienda para roles puramente administrativos (Opcional)
    // Si quieres que el Admin de Cafeteria NO compre, podrias bloquear /store/ aqui.
  } catch (error) {
    console.error("Error al validar sesion. Limpiando datos por seguridad.");
    localStorage.clear();
    window.location.replace("/index.html");
  }
})();
