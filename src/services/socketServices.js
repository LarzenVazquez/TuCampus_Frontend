import { io } from "socket.io-client";
import { sessionManager } from "../js/sessionManager"; 

// Usa tu variable de entorno que apunta al backend en Railway
const BASE_URL = import.meta.env.VITE_API_URL; 

export const socket = io(BASE_URL);

socket.on("connect", () => {
  // En cuanto nos conectamos, vemos si hay un usuario logueado
  const user = sessionManager.getUser();
  if (user && user.id) {
    // Le decimos al backend "¡Oye, soy este ID! Úneme a mi cuarto"
    socket.emit("join_user_room", user.id);
  }
});