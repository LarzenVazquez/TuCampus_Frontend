import { defineConfig } from "vite";
import { resolve } from "path";

export default defineConfig({
  server: {
    host: true, // Esto abre el acceso para que Docker/OWASP ZAP puedan conectarse
    port: 5173,
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),

        // Admin
        admin: resolve(__dirname, "admin/index.html"),
        admin_editar_producto: resolve(__dirname, "admin/editar-producto.html"),
        admin_kds: resolve(__dirname, "admin/kds.html"),
        admin_market_admin: resolve(__dirname, "admin/market-admin.html"),
        admin_market_review: resolve(__dirname, "admin/market-review.html"),
        admin_menu: resolve(__dirname, "admin/menu.html"),
        admin_nuevo_producto: resolve(__dirname, "admin/nuevo-producto.html"),
        admin_users: resolve(__dirname, "admin/users.html"),

        // Auth
        auth_forgot: resolve(__dirname, "auth/forgot-password.html"),
        auth_register: resolve(__dirname, "auth/register.html"),
        auth_reset: resolve(__dirname, "auth/reset-password.html"),
        auth_verifyEmail: resolve(__dirname, "auth/verify-email.html"),

        //IA/Neurona
        ia_neurona: resolve(__dirname, "ia/neurona.html"),

        // Marketplace
        marketplace: resolve(__dirname, "marketplace/index.html"),
        marketplace_mis_anuncios: resolve(
          __dirname,
          "marketplace/mis-anuncios.html",
        ),
        marketplace_vender: resolve(__dirname, "marketplace/vender.html"),
        marketplace_chat: resolve(__dirname, "marketplace/chat.html"),
        marketplace_inbox: resolve(__dirname, "marketplace/inbox.html"),
        marketplace_producto: resolve(__dirname, "marketplace/producto.html"),

        // Perfil
        perfil: resolve(__dirname, "perfil/index.html"),
        perfil_historial: resolve(__dirname, "perfil/historial.html"),
        perfil_datos: resolve(__dirname, "perfil/datos-personales.html"),

        // Store
        store: resolve(__dirname, "store/index.html"),
        store_carrito: resolve(__dirname, "store/carrito.html"),
        store_confirmacion: resolve(__dirname, "store/confirmacion.html"),
        store_pedido: resolve(__dirname, "store/pedido.html"),
        store_producto: resolve(__dirname, "store/producto.html"),
        store_tracking: resolve(__dirname, "store/tracking.html"),
        store_beca: resolve(__dirname, "store/beca.html"),
      },
    },
  },
});
