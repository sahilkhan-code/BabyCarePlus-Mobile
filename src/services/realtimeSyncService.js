import { io } from 'socket.io-client';
import { BASE_URL } from '../utils/constants';
import eventBus from '../utils/eventBus';

let socket = null;
let joinedChildId = null;

const normalizeBaseUrl = () => String(BASE_URL || '').replace(/\/+$/, '');

export const connectRealtime = (token) => {
  if (!token) return null;
  if (socket?.auth?.token === token && socket.connected) return socket;
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
  }

  const baseUrl = normalizeBaseUrl();
  if (!baseUrl) return null;

  socket = io(baseUrl, {
    transports: ['websocket', 'polling'],
    autoConnect: true,
    auth: {
      token,
    },
  });

  socket.on('connect', () => {
    if (joinedChildId) {
      socket.emit('join_child', { childId: joinedChildId }, () => {});
    }
  });

  socket.on('connect_error', () => {});
  socket.on('disconnect', () => {});

  socket.on('child:data_changed', (payload) => {
    if (payload.entity === 'child' || payload.entity === 'member') {
      eventBus.emit('CHILD_ACCESS_CHANGED', payload);
      return;
    }
    eventBus.emit('CHILD_SYNC', payload);
  });

  return socket;
};

export const disconnectRealtime = () => {
  if (socket) {
    socket.removeAllListeners('child:data_changed');
    socket.disconnect();
  }
  socket = null;
  joinedChildId = null;
};

export const joinChildRoom = (childId) => {
  const id = Number(childId);
  if (!socket || !id) return;

  if (joinedChildId && joinedChildId !== id) {
    socket.emit('leave_child', { childId: joinedChildId });
  }

  socket.emit('join_child', { childId: id }, () => {});
  joinedChildId = id;
};

export const leaveChildRoom = (childId) => {
  const id = Number(childId || joinedChildId);
  if (!socket || !id) return;
  socket.emit('leave_child', { childId: id }, () => {});
  if (joinedChildId === id) joinedChildId = null;
};
