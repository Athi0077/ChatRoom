import { useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';

const SOCKET_SERVER_URL = import.meta.env.VITE_BACKEND_URL || 'https://chatroom-3d5h.onrender.com';

const useWebRTC = (roomId, user) => {
  const [participants, setParticipants] = useState([]);
  const [messages, setMessages] = useState([]);
  const [isMuted, setIsMuted] = useState(false);
  const [error, setError] = useState(null);
  
  const socketRef = useRef();
  const localStreamRef = useRef();
  const peersRef = useRef({}); // { socketId: RTCPeerConnection }
  const remoteStreamsRef = useRef({}); // { socketId: MediaStream }

  // Expose a way to force re-render when streams change
  const [, setForceRender] = useState({});

  const iceServers = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' }
    ]
  };

  useEffect(() => {
    socketRef.current = io(SOCKET_SERVER_URL);
    const socket = socketRef.current;

    // Get Local Media Stream
    navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      .then((stream) => {
        localStreamRef.current = stream;
        socket.emit('join-room', { roomId, user });
      })
      .catch((err) => {
        console.error("Microphone access denied:", err);
        setError("Microphone access required");
        // Still join room even if mic fails
        socket.emit('join-room', { roomId, user });
      });

    socket.on('room-participants', (users) => {
      // Filter out our own socket from the remote participants list
      const remoteUsers = users.filter(u => u.socketId !== socket.id);
      setParticipants(remoteUsers);
      
      // We do NOT initiate WebRTC here. The existing users will detect us 
      // via 'user-joined' and send us offers.
    });

    socket.on('user-joined', ({ socketId, user: newUser }) => {
      setParticipants(prev => [...prev, { socketId, ...newUser }]);
      // The person joining doesn't initiate; they wait for offers from existing people
      // Actually, standard practice: new person receives offers from everyone else,
      // OR new person sends offers to everyone. 
      // Let's have the ALREADY existing users send offers to the NEW user.
      const peer = createPeerConnection(socketId, true);
      peersRef.current[socketId] = peer;
    });

    socket.on('webrtc-offer', async ({ fromSocketId, offer, user: fromUser }) => {
      const peer = createPeerConnection(fromSocketId, false);
      peersRef.current[fromSocketId] = peer;
      
      await peer.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);
      
      socket.emit('webrtc-answer', { targetSocketId: fromSocketId, answer });
    });

    socket.on('webrtc-answer', async ({ fromSocketId, answer }) => {
      const peer = peersRef.current[fromSocketId];
      if (peer) {
        await peer.setRemoteDescription(new RTCSessionDescription(answer));
      }
    });

    socket.on('webrtc-ice-candidate', async ({ fromSocketId, candidate }) => {
      const peer = peersRef.current[fromSocketId];
      if (peer && candidate) {
        try {
          await peer.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (e) {
          console.error("Error adding received ice candidate", e);
        }
      }
    });

    socket.on('user-left', ({ socketId }) => {
      setParticipants(prev => prev.filter(p => p.socketId !== socketId));
      if (peersRef.current[socketId]) {
        peersRef.current[socketId].close();
        delete peersRef.current[socketId];
      }
      if (remoteStreamsRef.current[socketId]) {
        delete remoteStreamsRef.current[socketId];
      }
      setForceRender({});
    });

    socket.on('receive-message', (message) => {
      setMessages(prev => [...prev, message]);
    });

    socket.on('kicked', () => {
      window.location.href = '/'; // Simple redirect for now
    });

    socket.on('room-ended', () => {
      window.location.href = '/'; // Simple redirect for now
    });

    return () => {
      socket.disconnect();
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
      }
      Object.values(peersRef.current).forEach(peer => peer.close());
    };
  }, [roomId]);

  const createPeerConnection = (targetSocketId, isInitiator) => {
    const peer = new RTCPeerConnection(iceServers);

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        socketRef.current.emit('webrtc-ice-candidate', {
          targetSocketId,
          candidate: event.candidate,
        });
      }
    };

    peer.ontrack = (event) => {
      remoteStreamsRef.current[targetSocketId] = event.streams[0];
      setForceRender({}); // Trigger re-render to attach audio streams
    };

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        peer.addTrack(track, localStreamRef.current);
      });
    }

    if (isInitiator) {
      peer.createOffer()
        .then(offer => {
          return peer.setLocalDescription(offer);
        })
        .then(() => {
          socketRef.current.emit('webrtc-offer', {
            targetSocketId,
            offer: peer.localDescription,
            user,
          });
        });
    }

    return peer;
  };

  const toggleMute = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
      }
    }
  };

  const sendMessage = (text) => {
    socketRef.current.emit('send-message', { roomId, message: text, user });
    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      text,
      sender: user,
      timestamp: new Date()
    }]);
  };

  const kickUser = (socketId) => {
    socketRef.current.emit('kick-participant', { roomId, targetSocketId: socketId });
  };

  const endRoom = () => {
    socketRef.current.emit('end-room', { roomId });
  };

  return {
    participants,
    messages,
    isMuted,
    error,
    toggleMute,
    sendMessage,
    kickUser,
    endRoom,
    remoteStreams: remoteStreamsRef.current,
  };
};

export default useWebRTC;
