import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

export function getRealtimeSocket(): Socket {
  if (!socket) {
    // Connect to current origin window host
    socket = io({
      transports: ["websocket", "polling"],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socket.on("connect", () => {
      console.log("🟢 [Socket.io Client] Connected to real-time server with ID:", socket?.id);
    });

    socket.on("disconnect", (reason) => {
      console.warn("🟡 [Socket.io Client] Disconnected:", reason);
    });
  }

  return socket;
}

export function joinRoleChannel(role: string, classId?: string) {
  const sk = getRealtimeSocket();
  if (sk.connected) {
    sk.emit("join_role_room", { role, classId });
  } else {
    sk.once("connect", () => {
      sk.emit("join_role_room", { role, classId });
    });
  }
}
