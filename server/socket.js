

const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const cookie = require('cookie');

let io;

const activeUsers = {};

const stringToColor = (str) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const color = Math.floor(Math.abs((Math.sin(hash) * 16777215) % 16777215)).toString(16);
  return '#' + '000000'.substring(0, 6 - color.length) + color;
};

const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true,
    },
  });

const getHandshakeToken = (socket) => {
  const authToken = socket.handshake.auth?.token;
  if (authToken) return authToken;

  const authHeader = socket.handshake.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice('Bearer '.length);
  }

  const cookies = socket.handshake.headers.cookie;
  if (!cookies) return null;

  const parsedCookies = cookie.parse(cookies);
  return parsedCookies.accessToken || null;
};

io.use((socket, next) => {
  try {
    const token = getHandshakeToken(socket);
    if (!token) return next(new Error('Authentication error: No token'));

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret_key_123');

    socket.user = {
      id: decoded.id,
      email: decoded.email,
      color: stringToColor(decoded.id),
    };

    next();
  } catch (err) {
    console.error('Socket auth error:', err.message);
    next(new Error('Authentication error: Invalid token'));
  }
});

io.on('connection', (socket) => {

    activeUsers[socket.id] = { ...socket.user, currentRoom: null };

    socket.on('join_dashboard', (dashboardId) => {

      const prevRoom = activeUsers[socket.id].currentRoom;
      if (prevRoom) {
        socket.leave(prevRoom);
        socket.to(prevRoom).emit('user_left', { socketId: socket.id, userId: socket.user.id });
      }

      const roomName = `dashboard_${dashboardId}`;
      socket.join(roomName);
      activeUsers[socket.id].currentRoom = roomName;

      socket.to(roomName).emit('user_joined', { 
        socketId: socket.id, 
        user: socket.user 
      });

      const roomSockets = io.sockets.adapter.rooms.get(roomName);
      const usersInRoom = [];
      if (roomSockets) {
        for (const sid of roomSockets) {
          if (sid !== socket.id && activeUsers[sid]) {
            usersInRoom.push({ socketId: sid, user: activeUsers[sid] });
          }
        }
      }
      socket.emit('room_users', usersInRoom);
    });

    socket.on('leave_dashboard', () => {
      const roomName = activeUsers[socket.id]?.currentRoom;
      if (roomName) {
        socket.leave(roomName);
        socket.to(roomName).emit('user_left', { socketId: socket.id, userId: socket.user.id });
        activeUsers[socket.id].currentRoom = null;
      }
    });

socket.on('cursor_move', (position) => {
      const roomName = activeUsers[socket.id]?.currentRoom;
      if (roomName) {

        socket.to(roomName).emit('cursor_moved', {
          socketId: socket.id,
          user: socket.user,
          position
        });
      }
    });

socket.on('widget_added', (widget) => {
      const roomName = activeUsers[socket.id]?.currentRoom;
      if (roomName) socket.to(roomName).emit('widget_added', widget);
    });

    socket.on('widget_updated', (widget) => {
      const roomName = activeUsers[socket.id]?.currentRoom;
      if (roomName) socket.to(roomName).emit('widget_updated', widget);
    });

    socket.on('widget_deleted', (widgetId) => {
      const roomName = activeUsers[socket.id]?.currentRoom;
      if (roomName) socket.to(roomName).emit('widget_deleted', widgetId);
    });

    socket.on('layout_updated', (layout) => {
      const roomName = activeUsers[socket.id]?.currentRoom;
      if (roomName) socket.to(roomName).emit('layout_updated', layout);
    });

    socket.on('dashboard_synced', (widgets) => {
      const roomName = activeUsers[socket.id]?.currentRoom;
      if (roomName) socket.to(roomName).emit('dashboard_synced', widgets);
    });

    socket.on('disconnect', () => {
      const roomName = activeUsers[socket.id]?.currentRoom;
      if (roomName) {
        socket.to(roomName).emit('user_left', { socketId: socket.id, userId: socket.user.id });
      }
      delete activeUsers[socket.id];
    });
  });

  return io;
};

const getIO = () => {
  if (!io) throw new Error('Socket.io is not initialized!');
  return io;
};

module.exports = { initSocket, getIO };
