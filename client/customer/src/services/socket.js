import { io } from 'socket.io-client';

const socketUrl = (import.meta.env.NEXT_PUBLIC_SOCKET_URL || import.meta.env.VITE_SOCKET_URL)?.trim();
const socket = io(socketUrl || 'http://localhost:5000', {
  autoConnect: false,
  reconnection: false,
  transports: ['websocket', 'polling'],
});
let connectionAttempted = false;

export const getSocket = () => {
  if (socketUrl && !socket.connected && !connectionAttempted) {
    connectionAttempted = true;
    socket.connect();
  }
  return socket;
};

export default socket;
