(function () {
  const token = localStorage.getItem("token");
  const userData = localStorage.getItem("user");
  const path = window.location.pathname;

  const isRoot = path === "/" || path.endsWith("/index.html") || path === "";
  const isAuthFolder = path.includes("/auth/");

  const isLoginPage =
    isRoot &&
    !path.includes("/store/") &&
    !path.includes("/admin/") &&
    !path.includes("/marketplace/") &&
    !path.includes("/perfil/");

  const isPublicPage = isLoginPage || isAuthFolder;

  if (!token || !userData) {
    if (!isPublicPage) {
      console.warn("Acceso restringido. Redirigiendo al Login.");
      window.location.replace("/index.html");
    }
    return;
  }

  try {
    const user = JSON.parse(userData);
    const rol = user.rol; // 'A', 'A_C', 'A_V', 'Al'

    const isAdmin = rol === "A" || rol === "A_C";
    const isAlumnoVendedor = rol === "A_V";
    const isAlumnoNormal = rol === "Al";

    if (isPublicPage) {
      const destination = isAdmin ? "/admin/index.html" : "/store/index.html";
      window.location.replace(destination);
      return;
    }
    if (path.includes("/admin/") && !isAdmin) {
      console.error("Permisos insuficientes para área administrativa.");
      window.location.replace("/store/index.html");
      return;
    }
    const soloAdminMaestro = [
      "/admin/market-admin.html",
      "/admin/users.html",
      "/admin/logs-admin.html",
    ];
    const soloCocina = [
      "/admin/kds.html",
      "/admin/menu.html",
      "/admin/nuevo-producto.html",
      "/admin/editar-producto.html",
    ];

    if (rol === "A_C" && soloAdminMaestro.some((p) => path.includes(p))) {
      console.error("Esta sección es exclusiva del administrador maestro.");
      window.location.replace("/admin/index.html");
      return;
    }
    if (rol === "A" && soloCocina.some((p) => path.includes(p))) {
      console.error("Esta sección es exclusiva del área de cocina.");
      window.location.replace("/admin/index.html");
      return;
    }

    if (path.includes("/marketplace/vender.html")) {
      if (!isAlumnoVendedor && rol !== "A") {
        console.warn("Solo vendedores verificados pueden publicar.");
        window.location.replace("/marketplace/index.html");
      }
    }
    if (path.includes("/marketplace/mis-anuncios.html")) {
      if (!isAlumnoVendedor && rol !== "A") {
        window.location.replace("/marketplace/index.html");
      }
    }
  } catch (error) {
    console.error("Error al validar sesión:", error);
    localStorage.clear();
    window.location.replace("/index.html");
  }
})();
