import { io } from "socket.io-client";

const baseURL = (import.meta.env.VITE_API_URL || "").replace(/\/api\/?$/, "");

export const socket = io(baseURL, {
  transports: ['websocket'],
  upgrade: false
});
