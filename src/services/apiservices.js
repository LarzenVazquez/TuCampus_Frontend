import axios from "axios";
import forge from "node-forge";

const BASE_URL = import.meta.env.VITE_API_URL;

const api = axios.create({
  baseURL: BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers = config.headers || {};
    config.headers["Authorization"] = `Bearer ${token}`;
  }
  return config;
});

export const apiService = {
  auth: {
    login: async (email, password, captchaToken) => {
      const {
        data: { publicKey: pem },
      } = await api.get("/auth/public-key");
      const publicKey = forge.pki.publicKeyFromPem(pem);
      const aesKey = forge.random.getBytesSync(16);
      const iv = forge.random.getBytesSync(16);

      const cipher = forge.cipher.createCipher("AES-CBC", aesKey);
      cipher.start({ iv });
      cipher.update(forge.util.createBuffer(password));
      cipher.finish();
      const encryptedPassword = forge.util.encode64(cipher.output.getBytes());

      const encryptedAesKey = forge.util.encode64(
        publicKey.encrypt(forge.util.bytesToHex(aesKey)),
      );

      return await api.post("/auth/login", {
        email,
        encryptedPassword,
        encryptedAesKey,
        iv: forge.util.bytesToHex(iv),
        captchaToken,
      });
    },
    register: async (userData) => {
      return await api.post("/auth/register", userData);
    },
    changePassword: async (currentPassword, newPassword) => {
      // 1. Obtenemos la llave pública del servidor
      const {
        data: { publicKey: pem },
      } = await api.get("/auth/public-key");
      const publicKey = forge.pki.publicKeyFromPem(pem);

      // 2. Creamos llaves maestras temporales
      const aesKey = forge.random.getBytesSync(16);
      const iv = forge.random.getBytesSync(16);

      // 3. Encriptamos la contraseña ACTUAL
      const cipher1 = forge.cipher.createCipher("AES-CBC", aesKey);
      cipher1.start({ iv });
      cipher1.update(forge.util.createBuffer(currentPassword));
      cipher1.finish();
      const encryptedCurrentPassword = forge.util.encode64(
        cipher1.output.getBytes(),
      );

      // 4. Encriptamos la NUEVA contraseña
      const cipher2 = forge.cipher.createCipher("AES-CBC", aesKey);
      cipher2.start({ iv });
      cipher2.update(forge.util.createBuffer(newPassword));
      cipher2.finish();
      const encryptedNewPassword = forge.util.encode64(
        cipher2.output.getBytes(),
      );

      // 5. Encriptamos la llave maestra
      const encryptedAesKey = forge.util.encode64(
        publicKey.encrypt(forge.util.bytesToHex(aesKey)),
      );

      // 6. Mandamos el paquete blindado
      return await api.put("/auth/change-password", {
        encryptedCurrentPassword,
        encryptedNewPassword,
        encryptedAesKey,
        iv: forge.util.bytesToHex(iv),
      });
    },
    uploadIdentityFile: async (file) => {
      const formData = new FormData();
      formData.append("image", file);
      const { data } = await api.post("/auth/upload-identity", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return data;
    },
    verifyEmail: async (token) => {
      const { data } = await api.get(`/auth/verify-email?token=${token}`);
      return data;
    },
    forgotPassword: async (email) => {
      const { data } = await api.post("/auth/forgot-password", { email });
      return data;
    },
    resetPassword: async (token, newPassword) => {
      const { data } = await api.post("/auth/reset-password", {
        token,
        newPassword,
      });
      return data;
    },

    getProfile: async () => {
      return await api.get("/auth/profile");
    },

    logout: async () => {
      try {
        await api.post("/auth/logout");
      } finally {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/index.html";
      }
    },
  },
  notifications: {
    get: () => api.get("/notifications"),
    markAsRead: () => api.put("/notifications/read"),
  },
  products: {
    // Rutas de Cafetería (Coinciden con cafeRoutes.js)
    getAll: async () => {
      const { data } = await api.get("/cafe/items");
      return data;
    },
    getById: async (id) => {
      const { data } = await api.get(`/cafe/items/${id}`);
      return data;
    },
    search: async (query) => {
      const { data } = await api.get(`/cafe/search?q=${query}`);
      return data;
    },
    publish: async (productData) => {
      return await api.post("/cafe/publish", productData);
    },
    // Ajustado a tu ruta: router.put("/edit/:id", ...)
    update: async (id, productData) => {
      const { data } = await api.put(`/cafe/edit/${id}`, productData);
      return data;
    },
    // Ajustado a tu ruta: router.delete("/remove/:id", ...)
    delete: async (id) => {
      const { data } = await api.delete(`/cafe/remove/${id}`);
      return data;
    },
    getMyItems: async () => {
      const { data } = await api.get("/cafe/my-items");
      return data;
    },
    getMenuBeca: async () => {
      const { data } = await api.get("/cafe/menu-beca");
      return data;
    },
  },

  admin: {
    getStats: async () => {
      const { data } = await api.get("/admin/stats");
      return data;
    },
    getUsers: async () => {
      const { data } = await api.get("/admin/users");
      return data;
    },
    getLogs: async () => {
      const { data } = await api.get("/admin/logs");
      return data;
    },
    updateUserStatus: async (id, statusData) => {
      const { data } = await api.patch(
        `/admin/update-status/${id}`,
        statusData,
      );
      return data;
    },
    verifySeller: async (id) => {
      const { data } = await api.patch(`/admin/verify-seller/${id}`);
      return data;
    },
    toggleBeca: async (id, esBecado) => {
      const { data } = await api.patch(`/admin/beca/${id}`, { esBecado });
      return data;
    },
    // Reemplaza a deleteUser: nunca se borra un usuario (tiene registros
    // relacionados con ON DELETE RESTRICT), se activa/desactiva su acceso.
    toggleUserActive: async (id, activo) => {
      const { data } = await api.patch(`/admin/user/${id}/active`, {
        activo,
      });
      return data;
    },
    // Crea cuentas de staff (Admin, Cocina, Vendedor). Los alumnos se
    // registran ellos mismos por el flujo público.
    createUser: async (userData) => {
      const { data } = await api.post("/admin/users", userData);
      return data;
    },
  },

  orders: {
    saveCart: async (items, total) => {
      const { data } = await api.post("/orders/cart", { items, total });
      return data;
    },
    getGlobalStats: async () => {
      const { data } = await api.get("/orders/stats");
      return data;
    },
    getCart: async () => {
      const { data } = await api.get("/orders/cart");
      return data;
    },
    getKitchenOrders: async () => {
      const { data } = await api.get("/orders/kitchen");
      return data;
    },
    createPreference: async (carritoArray) => {
      // Enviamos el array de items para que Mercado Pago genere el link de cobro
      const { data } = await api.post("/orders/create-preference", {
        items: carritoArray,
      });
      return data;
    },
    checkout: async (metodoPago, items) => {
      // Esta función es vital para procesar la orden después del pago
      const { data } = await api.post("/orders/checkout", {
        metodoPago,
        items,
      });
      return data;
    },
    checkoutBeca: async (productId) => {
      // Reclama el platillo del "menú de beca" del día (gratis, 1 vez al
      // día). El backend valida que el producto esté habilitado por la
      // cocina para beca; no se puede usar con productos arbitrarios.
      const { data } = await api.post("/orders/beca/checkout", { productId });
      return data;
    },
    markAsReady: async (orderId) => {
      const { data } = await api.put(`/orders/ready/${orderId}`);
      return data;
    },
    getMyOrders: async () => {
      const { data } = await api.get("/orders/me");
      return data;
    },
    getActiva: async () => {
      // Devuelve la orden activa del usuario (beca o normal), la que aún
      // no llega a estado ENTREGADO. Usada para pintar la barra de
      // progreso en el home. Ver orderController.getOrdenActiva.
      const { data } = await api.get("/orders/activa");
      return data;
    },
  },
  ia: {
    // Sustituye a getQuickBuy, ahora consulta los resultados procesados (Tendencias)
    getResults: async () => {
      const { data } = await api.get("/ia/results");
      return data;
    },

    // Consulta por lenguaje natural (A, AL, A_V)
    ask: async (prompt) => {
      const { data } = await api.get(
        `/ia/ask?prompt=${encodeURIComponent(prompt)}`,
      );
      return data;
    },

    // Entrenamiento manual (Solo A_C)
    train: async () => {
      const { data } = await api.post("/ia/train");
      return data;
    },

    // Botón de pánico/reinicio (Solo A_C)
    reset: async () => {
      const { data } = await api.post("/ia/reset");
      return data;
    },
  },
  chat: {
    openChat: async (vendedorId, productoId) => {
      const { data } = await api.post("/chat/open", {
        vendedorId,
        productoId,
      });
      return data;
    },
    getMyInbox: async () => {
      const { data } = await api.get("/chat/my-inbox");
      return data;
    },
    getMessages: async (chatId) => {
      const { data } = await api.get(`/chat/${chatId}`);
      return data;
    },
    sendMessage: async (chatId, contenido) => {
      const { data } = await api.post("/chat/send", { chatId, contenido });
      return data;
    },
  },
market: {
    getAll: async () => {
      const { data } = await api.get("/market/all");
      return data;
    },
    publish: async (marketData) => {
      const { data } = await api.post("/market/publish", marketData);
      return data;
    },
    getMyItems: async () => {
      const { data } = await api.get("/market/my-items");
      return data;
    },
    update: async (id, marketData) => {
      const { data } = await api.put(`/market/edit/${id}`, marketData);
      return data;
    },
    delete: async (id) => {
      const { data } = await api.delete(`/market/remove/${id}`);
      return data;
    },
    // ✨ ESTA ES LA FUNCIÓN CORRECTA (Única)
    moderate: async (id, estatus, motivo = "") => {
      const { data } = await api.patch(`/market/moderate/${id}`, {
        estatus,
        motivoRechazo: motivo,
      });
      return data;
    },
    getPending: async () => {
      const { data } = await api.get("/market/admin/pendientes");
      return data;
    },
    getStats: async () => {
      const { data } = await api.get("/market/admin/stats");
      return data;
    }
  },
};