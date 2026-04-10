/**
 * sessionManager.js
 * Centraliza la persistencia de datos de usuario, tokens y carritos.
 */
import { apiService } from "../services/apiservices";

export const sessionManager = {
  // Guarda los datos tras un Login o Registro exitoso
  setSession: (token, user) => {
    if (token) localStorage.setItem("token", token);
    if (user) localStorage.setItem("user", JSON.stringify(user));
  },

  // Recupera el objeto de usuario parseado
  getUser: () => {
    try {
      const user = localStorage.getItem("user");
      return user ? JSON.parse(user) : null;
    } catch (error) {
      console.error("Error al parsear el usuario del storage:", error);
      return null;
    }
  },

  // Recupera el token JWT
  getToken: () => localStorage.getItem("token"),

  // Limpia la sesion y redirige al inicio
  logout: async () => {
    try {
      // Solo la petición al servidor
      await apiService.auth.logout();
    } catch (error) {
      console.error("Error en logout server:", error);
    } finally {
      // Limpieza de datos
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    }
  },

  /**
   * Recupera el carrito especifico del usuario logueado.
   * Estructura la clave como 'cart_usuario@mail.com' para evitar
   * mezclar productos entre diferentes cuentas en la misma PC.
   */
  getCart: () => {
    const user = sessionManager.getUser();
    if (!user || !user.email) return [];

    try {
      const cartKey = `cart_${user.email}`;
      const cart = localStorage.getItem(cartKey);
      return cart ? JSON.parse(cart) : [];
    } catch (error) {
      console.error("Error al recuperar el carrito del storage:", error);
      return [];
    }
  },

  // Actualiza solo una parte del usuario (ej. cuando cambia su foto)
  updateUser: (newData) => {
    const currentUser = sessionManager.getUser();
    if (currentUser) {
      const updatedUser = { ...currentUser, ...newData };
      localStorage.setItem("user", JSON.stringify(updatedUser));
      return updatedUser;
    }
    return null;
  },
};
