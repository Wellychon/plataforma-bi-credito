import { Server } from 'socket.io';

interface AuthenticatedSocket {
  userId?: string;
  empresaId?: string;
}

export function setupSocket(io: Server) {
  // Middleware for socket authentication
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    
    if (!token) {
      return next(new Error('Authentication required'));
    }

    // In production, verify JWT token here
    // For now, just extract from token payload
    try {
      // Mock authentication - replace with real JWT verification
      const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
      (socket as any).userId = payload.sub;
      (socket as any).empresaId = payload.empresa_id;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User ${(socket as any).userId} connected to CRM service`);

    // Join company room for real-time updates
    const empresaId = (socket as any).empresaId;
    socket.join(`empresa_${empresaId}`);

    // Handle client-specific room joining
    socket.on('join_client_room', (clienteId: string) => {
      socket.join(`cliente_${clienteId}`);
    });

    // Handle new message events
    socket.on('new_message', (data: {
      cliente_id: string;
      conteudo: string;
      tipo: string;
    }) => {
      // Broadcast to all users in the client room
      socket.to(`cliente_${data.cliente_id}`).emit('message_received', {
        ...data,
        usuario_id: (socket as any).userId,
        timestamp: new Date()
      });
    });

    // Handle task updates
    socket.on('task_update', (data: {
      tarefa_id: string;
      status: string;
      cliente_id: string;
    }) => {
      socket.to(`empresa_${empresaId}`).emit('task_updated', data);
      socket.to(`cliente_${data.cliente_id}`).emit('task_updated', data);
    });

    socket.on('disconnect', () => {
      console.log(`User ${(socket as any).userId} disconnected from CRM service`);
    });
  });

  return io;
}