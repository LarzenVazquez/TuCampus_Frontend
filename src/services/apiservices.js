import axios from "axios";
import forge from "node-forge";

/* Configuración de la URL base desde el entorno */
const BASE_URL = import.meta.env.VITE_API_URL;

/* Instancia de axios para peticiones globales */
const api = axios.create({
  baseURL: BASE_URL,
});

/* Interceptor para adjuntar el token Bearer de forma blindada */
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
    /* Login Seguro con Cifrado Híbrido RSA/AES */
    login: async (email, password) => {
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
      });
    },

    /* Registro de usuario estándar */
    register: async (userData) => {
      return await api.post("/auth/register", userData);
    },

    uploadIdentityFile: async (file) => {
      const formData = new FormData();
      formData.append("image", file);
      const { data } = await api.post("/auth/upload-identity", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return data;
    },

    /* Cierre de sesión y limpieza de persistencia local */
    logout: async () => {
      try {
        await api.post("/auth/logout");
      } finally {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/index.html";
      }
    },

    getProfile: async () => {
      return await api.get("/auth/profile");
    },
  },

  products: {
    getAll: async () => {
      const { data } = await api.get("/cafe/items");
      return data;
    },
    search: async (query) => {
      const { data } = await api.get(`/cafe/search?q=${query}`);
      return data;
    },
  },
  orders: {
    /* NUEVO: Guarda el estado actual del carrito en la DB */
    saveCart: async (items, total) => {
      // Esta ruta apunta a router.post("/cart", ...) en tu backend
      const { data } = await api.post("/orders/cart", { items, total });
      return data;
    },

    /* NUEVO: Recupera el carrito guardado del usuario logueado */
    getCart: async () => {
      // Esta ruta apunta a router.get("/cart", ...) en tu backend
      const { data } = await api.get("/orders/cart");
      return data;
    },

    getKitchenOrders: async () => {
      const { data } = await api.get("/orders/kitchen");
      return data;
    },

    createPreference: async (carritoArray) => {
      const { data } = await api.post("/orders/create-preference", { items: carritoArray });
      return data; 
  },
  checkout: async (metodoPago, items) => {
      // Le avisa al backend que el pago ya se hizo para generar el QR y bajar el stock
      const { data } = await api.post("/orders/checkout", { metodoPago, items });
      return data;
    },
  },

  markAsReady: async (orderId) => {
      const { data } = await api.put(`/orders/ready/${orderId}`);
      return data;
    },
    getMyOrders: async () => {
      const { data } = await api.get("/orders/me");
      return data;
    },
  
};
