export const sessionManager = {
  setSession: (token, user) => {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
  },

  getUser: () => {
    const user = localStorage.getItem("user");
    return user ? JSON.parse(user) : null;
  },

  getToken: () => localStorage.getItem("token"),

  logout: () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/index.html";
  },

  getCart: () => {
    const user = sessionManager.getUser();
    if (!user) return [];
    const cart = localStorage.getItem(`cart_${user.email}`);
    return cart ? JSON.parse(cart) : [];
  },
  logout: () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    // Limpiar carritos específicos si es necesario
    window.location.replace("/index.html");
  },
  getUser: () => {
    const user = localStorage.getItem("user");
    return user ? JSON.parse(user) : null;
  },
};
