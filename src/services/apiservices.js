import axios from "axios";
import forge from "node-forge";

const BASE_URL = import.meta.env.VITE_API_URL;

const api = axios.create({
  baseURL: BASE_URL,
});

// Interceptor para inyectar el token en cada peticion de forma automatica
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
    /* Login con Cifrado RSA/AES */
    login: async (email, password) => {
      // 1. Obtener llave publica del servidor
      const {
        data: { publicKey: pem },
      } = await api.get("/auth/public-key");
      const publicKey = forge.pki.publicKeyFromPem(pem);

      // 2. Generar llaves simetricas temporales
      const aesKey = forge.random.getBytesSync(16);
      const iv = forge.random.getBytesSync(16);

      // 3. Cifrar password con AES
      const cipher = forge.cipher.createCipher("AES-CBC", aesKey);
      cipher.start({ iv });
      cipher.update(forge.util.createBuffer(password));
      cipher.finish();
      const encryptedPassword = forge.util.encode64(cipher.output.getBytes());

      // 4. Cifrar la llave AES con la RSA del servidor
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

    getProfile: async () => {
      const { data } = await api.get("/auth/profile");
      return data;
    },

    logout: async () => {
      try {
        await api.post("/auth/logout");
      } finally {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.replace("/index.html");
      }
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
    // Sincroniza el carrito local con la DB
    saveCart: async (items, total) => {
      const { data } = await api.post("/orders/cart", { items, total });
      return data;
    },

    // Recupera el carrito guardado del usuario
    getCart: async () => {
      const { data } = await api.get("/orders/cart");
      return data;
    },

    // Crea la preferencia de Mercado Pago
    createPreference: async (items) => {
      const { data } = await api.post("/orders/create-preference", { items });
      return data;
    },

    // Finaliza la orden despues del pago (baja stock y genera QR)
    checkout: async (metodoPago, items) => {
      const { data } = await api.post("/orders/checkout", {
        metodoPago,
        items,
      });
      return data;
    },

    // Rutas para el Alumno (Rastreo)
    getMyOrders: async () => {
      const { data } = await api.get("/orders/me");
      return data;
    },

    // Rutas para el Admin/Cocina (KDS)
    getKitchenOrders: async () => {
      const { data } = await api.get("/orders/kitchen");
      return data;
    },

    markAsReady: async (orderId) => {
      const { data } = await api.put(`/orders/ready/${orderId}`);
      return data;
    },
  },
};
