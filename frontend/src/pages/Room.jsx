import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';
import useWebRTC from '../hooks/useWebRTC';
import axios from 'axios';
import { Mic, MicOff, LogOut, Send, Users, ShieldAlert, PhoneOff } from 'lucide-react';

const API_URL = `${import.meta.env.VITE_BACKEND_URL || 'https://chatroom-3d5h.onrender.com'}/api/rooms`;

const AudioRenderer = ({ stream }) => {
  const audioRef = useRef();
  useEffect(() => {
    if (audioRef.current && stream) {
      audioRef.current.srcObject = stream;
    }
  }, [stream]);
  // Use muted=false, autoplay=true for remote streams
  return <audio ref={audioRef} autoPlay playsInline />;
};

const Room = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  
  const [roomData, setRoomData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [chatMessage, setChatMessage] = useState('');
  
  // Custom Hook for WebRTC and Sockets
  const { 
    participants, 
    messages, 
    isMuted, 
    error: webrtcError,
    toggleMute, 
    sendMessage, 
    kickUser, 
    endRoom,
    remoteStreams
  } = useWebRTC(roomId, user);

  useEffect(() => {
    // Enable Background Mode for Capacitor Mobile Apps
    if (window.cordova && window.cordova.plugins && window.cordova.plugins.backgroundMode) {
      window.cordova.plugins.backgroundMode.enable();
      window.cordova.plugins.backgroundMode.on('activate', function() {
         window.cordova.plugins.backgroundMode.disableWebViewOptimizations(); 
      });
    }

    const fetchRoom = async () => {
      try {
        const res = await axios.get(`${API_URL}/${roomId}`);
        setRoomData(res.data.room);
      } catch (err) {
        console.error(err);
        // Maybe redirect if room doesn't exist
      } finally {
        setLoading(false);
      }
    };
    fetchRoom();

    return () => {
      if (window.cordova && window.cordova.plugins && window.cordova.plugins.backgroundMode) {
        window.cordova.plugins.backgroundMode.disable();
      }
    };
  }, [roomId]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!chatMessage.trim()) return;
    sendMessage(chatMessage);
    setChatMessage('');
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  const isCreator = roomData?.createdBy === user?.name;

  return (
    <div className="h-screen bg-gray-950 flex overflow-hidden">
      
      {/* Hidden Audio Elements for Remote Streams */}
      {Object.entries(remoteStreams).map(([socketId, stream]) => (
        <AudioRenderer key={socketId} stream={stream} />
      ))}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-gray-950">
        
        {/* Header */}
        <header className="h-16 border-b border-gray-800 bg-gray-900/50 backdrop-blur-xl flex items-center justify-between px-6 shrink-0">
          <div className="flex items-center gap-3">
            <h1 className="font-bold text-lg text-white">Room: {roomId}</h1>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-medium border border-emerald-500/20">
              Live
            </span>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={toggleMute}
              className={`p-2.5 rounded-xl transition-all ${
                isMuted 
                  ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30' 
                  : 'bg-indigo-500/20 text-indigo-400 hover:bg-indigo-500/30'
              }`}
            >
              {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
            <button
              onClick={() => navigate('/')}
              className="p-2.5 bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-white rounded-xl transition-all"
              title="Leave Room"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        {webrtcError && (
          <div className="bg-red-500/10 border-b border-red-500/20 text-red-400 p-3 text-center text-sm font-medium">
            {webrtcError}
          </div>
        )}

        {/* Participants Grid */}
        <div className="flex-1 p-6 overflow-y-auto">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            
            {/* Local User Card */}
            <div className="aspect-square bg-gray-900 border border-gray-800 rounded-2xl flex flex-col items-center justify-center p-4 relative overflow-hidden group shadow-lg">
              <div className="w-16 h-16 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-2xl font-bold mb-3 border border-indigo-500/30">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <span className="font-medium text-gray-200">{user?.name} (You)</span>
              {isMuted && (
                <div className="absolute top-3 right-3 bg-red-500/20 p-1.5 rounded-lg">
                  <MicOff className="w-4 h-4 text-red-400" />
                </div>
              )}
            </div>

            {/* Remote Participants */}
            {participants.map(p => (
              <div key={p.socketId} className="aspect-square bg-gray-900 border border-gray-800 rounded-2xl flex flex-col items-center justify-center p-4 relative overflow-hidden shadow-lg group">
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-2xl font-bold mb-3 border border-emerald-500/30">
                  {p.name?.charAt(0).toUpperCase()}
                </div>
                <span className="font-medium text-gray-200">{p.name}</span>
                
                {/* Admin Controls Overlay */}
                {isCreator && (
                  <div className="absolute inset-0 bg-gray-950/80 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button
                      onClick={() => kickUser(p.socketId)}
                      className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg text-sm flex items-center gap-2"
                    >
                      <LogOut className="w-4 h-4" /> Kick User
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Sidebar (Chat & Admin) */}
      <div className="w-80 border-l border-gray-800 bg-gray-900/30 flex flex-col shrink-0">
        
        {/* Admin Controls Section */}
        {isCreator && (
          <div className="p-4 border-b border-gray-800 bg-red-500/5">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4" /> Admin Controls
            </h3>
            <button
              onClick={endRoom}
              className="w-full py-2.5 px-4 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-colors"
            >
              <PhoneOff className="w-4 h-4" /> End Room for All
            </button>
          </div>
        )}

        <div className="p-4 border-b border-gray-800 flex items-center gap-2">
          <Users className="w-5 h-5 text-gray-400" />
          <h2 className="font-medium text-gray-200">Room Chat</h2>
        </div>

        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 ? (
            <div className="text-center text-gray-500 text-sm mt-10">
              No messages yet. Start the conversation!
            </div>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className={`flex flex-col ${msg.sender.name === user.name ? 'items-end' : 'items-start'}`}>
                <span className="text-xs text-gray-500 mb-1 px-1">{msg.sender.name}</span>
                <div className={`px-4 py-2 rounded-2xl max-w-[85%] text-sm ${
                  msg.sender.name === user.name 
                    ? 'bg-indigo-600 text-white rounded-br-none' 
                    : 'bg-gray-800 text-gray-200 rounded-bl-none'
                }`}>
                  {msg.text}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Chat Input */}
        <div className="p-4 border-t border-gray-800 bg-gray-900/50">
          <form onSubmit={handleSendMessage} className="relative">
            <input
              type="text"
              value={chatMessage}
              onChange={(e) => setChatMessage(e.target.value)}
              placeholder="Type a message..."
              className="w-full bg-gray-950 border border-gray-800 rounded-xl py-3 pl-4 pr-12 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={!chatMessage.trim()}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-indigo-400 hover:text-indigo-300 disabled:opacity-50 disabled:hover:text-indigo-400"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

    </div>
  );
};

export default Room;
