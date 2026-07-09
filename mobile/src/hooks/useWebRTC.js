import { useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { RTCPeerConnection, RTCIceCandidate, RTCSessionDescription, mediaDevices } from 'react-native-webrtc';

const SOCKET_SERVER_URL = 'https://chatroom-3d5h.onrender.com';

const useWebRTC = (roomId, user) => {
  const [participants, setParticipants] = useState([]);
  const [messages, setMessages] = useState([]);
  const [isMuted, setIsMuted] = useState(false);
  const [error, setError] = useState(null);
  
  const socketRef = useRef();
  const localStreamRef = useRef();
  const peersRef = useRef({}); // { socketId: RTCPeerConnection }
  const remoteStreamsRef = useRef({}); // { socketId: MediaStream }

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

    mediaDevices.getUserMedia({ audio: true, video: false })
      .then(stream => {
        localStreamRef.current = stream;

        socket.emit('join-room', { roomId, user });

        socket.on('user-joined', (newUsers) => {
          setParticipants(newUsers.filter(u => u.socketId !== socket.id));
        });

        socket.on('user-connected', async ({ socketId, user: connectedUser }) => {
          const peer = createPeerConnection(socketId, socket);
          peersRef.current[socketId] = peer;
          
          localStreamRef.current.getTracks().forEach(track => {
            peer.addTrack(track, localStreamRef.current);
          });

          const offer = await peer.createOffer();
          await peer.setLocalDescription(offer);
          socket.emit('webrtc-offer', { offer, to: socketId });
        });

        socket.on('webrtc-offer', async ({ offer, from }) => {
          const peer = createPeerConnection(from, socket);
          peersRef.current[from] = peer;

          await peer.setRemoteDescription(new RTCSessionDescription(offer));
          
          localStreamRef.current.getTracks().forEach(track => {
            peer.addTrack(track, localStreamRef.current);
          });

          const answer = await peer.createAnswer();
          await peer.setLocalDescription(answer);
          socket.emit('webrtc-answer', { answer, to: from });
        });

        socket.on('webrtc-answer', async ({ answer, from }) => {
          const peer = peersRef.current[from];
          if (peer) {
            await peer.setRemoteDescription(new RTCSessionDescription(answer));
          }
        });

        socket.on('webrtc-ice-candidate', async ({ candidate, from }) => {
          const peer = peersRef.current[from];
          if (peer && candidate) {
            await peer.addIceCandidate(new RTCIceCandidate(candidate));
          }
        });

        socket.on('user-disconnected', (socketId) => {
          if (peersRef.current[socketId]) {
            peersRef.current[socketId].close();
            delete peersRef.current[socketId];
          }
          if (remoteStreamsRef.current[socketId]) {
            delete remoteStreamsRef.current[socketId];
            setForceRender({});
          }
          setParticipants(prev => prev.filter(p => p.socketId !== socketId));
        });

        socket.on('receive-message', (msg) => {
          setMessages(prev => [...prev, msg]);
        });
        
        socket.on('kicked-from-room', () => {
           setError("You have been kicked by the creator.");
           socket.disconnect();
        });

        socket.on('room-ended', () => {
           setError("The room has been ended by the creator.");
           socket.disconnect();
        });

      })
      .catch(err => {
        console.error("Mic access denied or error:", err);
        setError("Microphone access is required for Voice Chat.");
      });

    return () => {
      socket.disconnect();
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
      }
      Object.values(peersRef.current).forEach(peer => peer.close());
    };
  }, [roomId, user]);

  const createPeerConnection = (socketId, socket) => {
    const peer = new RTCPeerConnection(iceServers);

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('webrtc-ice-candidate', { candidate: event.candidate, to: socketId });
      }
    };

    peer.ontrack = (event) => {
      remoteStreamsRef.current[socketId] = event.streams[0];
      setForceRender({});
    };

    return peer;
  };

  const toggleMute = useCallback(() => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
      }
    }
  }, []);

  const sendMessage = useCallback((text) => {
    const messageData = {
      roomId,
      text,
      sender: user,
    };
    socketRef.current.emit('send-message', messageData);
  }, [roomId, user]);

  const kickUser = useCallback((socketId) => {
     socketRef.current.emit('kick-user', { roomId, targetSocketId: socketId });
  }, [roomId]);

  const endRoom = useCallback(() => {
     socketRef.current.emit('end-room', { roomId });
  }, [roomId]);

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
