import { io } from 'socket.io-client';
import { getSocketUrl } from './runtimeConfig.js';
let socket;
export function connectSocket(token) { if (!token) return null; if (socket) return socket; socket = io(getSocketUrl(import.meta.env.VITE_SOCKET_URL), { auth: { token }, reconnection: true }); return socket; }
export function disconnectSocket() { socket?.disconnect(); socket = null; }
