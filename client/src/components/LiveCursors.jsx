

import { useEffect, useState, useRef } from 'react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';

export default function LiveCursors() {
  const socket = useSocket();
  const { user } = useAuth();
  const [remoteUsers, setRemoteUsers] = useState({});
  const containerRef = useRef(null);

  useEffect(() => {
    if (!socket) return;

    socket.on('room_users', (users) => {
      const usersMap = {};
      users.forEach(u => {
        usersMap[u.socketId] = { ...u.user, position: null };
      });
      setRemoteUsers(usersMap);
    });

    socket.on('user_joined', ({ socketId, user }) => {
      setRemoteUsers(prev => ({ ...prev, [socketId]: { ...user, position: null } }));
    });

    socket.on('user_left', ({ socketId }) => {
      setRemoteUsers(prev => {
        const copy = { ...prev };
        delete copy[socketId];
        return copy;
      });
    });

    socket.on('cursor_moved', ({ socketId, user, position }) => {
      setRemoteUsers(prev => ({
        ...prev,
        [socketId]: {
          ...prev[socketId],
          ...user,
          position
        }
      }));
    });

    return () => {
      socket.off('room_users');
      socket.off('user_joined');
      socket.off('user_left');
      socket.off('cursor_moved');
    };
  }, [socket]);

  useEffect(() => {
    if (!socket) return;
    
    let lastEmitTime = 0;
    const throttleDelay = 50;

    const handleMouseMove = (e) => {
      const now = Date.now();
      if (now - lastEmitTime < throttleDelay) return;
      
      lastEmitTime = now;

const position = {
        x: e.clientX,
        y: e.clientY
      };
      
      socket.emit('cursor_move', position);
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [socket]);

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" ref={containerRef}>
      
      {}
      <div className="absolute top-4 right-4 flex items-center gap-2 pointer-events-auto">
        {Object.values(remoteUsers).map((u, i) => (
          <div 
            key={i}
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-lg border-2 border-[#0f172a] animate-scale-in"
            style={{ backgroundColor: u.color || '#6366f1' }}
            title={u.email}
          >
            {u.email ? u.email.substring(0, 2).toUpperCase() : '?'}
          </div>
        ))}
        {Object.keys(remoteUsers).length > 0 && (
          <div className="text-xs font-medium text-gray-400 ml-2">
            {Object.keys(remoteUsers).length} online
          </div>
        )}
      </div>

      {}
      {Object.values(remoteUsers).map((u, i) => {
        if (!u.position) return null;
        return (
          <div
            key={i}
            className="absolute top-0 left-0 transition-transform duration-100 ease-linear flex flex-col items-start drop-shadow-xl"
            style={{ 
              transform: `translate(${u.position.x}px, ${u.position.y}px)`,
            }}
          >
            {}
            <svg 
              width="24" 
              height="36" 
              viewBox="0 0 24 36" 
              fill="none" 
              xmlns="http://www.w3.org/2000/svg"
              className="relative -left-[10px] -top-[10px]"
            >
              <path 
                d="M5.65376 12.3673H5.46026L5.31717 12.4976L0.500002 16.8829L0.500002 1.19841L11.7871 12.3673H5.65376Z" 
                fill={u.color || '#6366f1'} 
                stroke="white"
                strokeWidth="1.5"
              />
            </svg>
            
            {}
            <div 
              className="px-2 py-1 rounded-md text-[10px] font-bold text-white whitespace-nowrap -mt-2 ml-3"
              style={{ backgroundColor: u.color || '#6366f1' }}
            >
              {u.email ? u.email.split('@')[0] : 'Anonymous'}
            </div>
          </div>
        );
      })}
    </div>
  );
}
