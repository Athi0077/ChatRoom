import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';
import axios from 'axios';
import { Plus, Hash, LogOut, Copy, Check } from 'lucide-react';

const API_URL = `${import.meta.env.VITE_BACKEND_URL || 'https://chatroom-3d5h.onrender.com'}/api/rooms`;

const Home = () => {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  
  const [joinRoomId, setJoinRoomId] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState(null);
  const [createdRoomId, setCreatedRoomId] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleCreateRoom = async () => {
    setIsCreating(true);
    setError(null);
    try {
      const response = await axios.post(`${API_URL}/create`, {
        createdBy: user.name
      });
      const room = response.data.room;
      setCreatedRoomId(room.roomId);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create room');
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    if (!joinRoomId.trim()) return;

    setIsJoining(true);
    setError(null);
    try {
      const response = await axios.post(`${API_URL}/join`, {
        roomId: joinRoomId,
        name: user.name
      });
      const room = response.data.room;
      navigate(`/room/${room.roomId}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to join room. It may not exist or has ended.');
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <div className="min-h-screen p-8 flex flex-col items-center">
      {/* Header */}
      <header className="w-full max-w-4xl flex justify-between items-center mb-12">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500 flex items-center justify-center font-bold text-xl shadow-[0_0_15px_rgba(99,102,241,0.5)]">
            E
          </div>
          <h1 className="text-2xl font-bold tracking-tight">EchoRoom</h1>
        </div>
        
        <div className="flex items-center gap-4 bg-gray-900/50 backdrop-blur-md px-4 py-2 rounded-full border border-gray-800">
          <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-medium">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <span className="font-medium text-gray-200">{user?.name}</span>
          <button 
            onClick={logout}
            className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-400/10 rounded-full transition-colors ml-2"
            title="Log out"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Actions */}
      <main className="w-full max-w-4xl grid md:grid-cols-2 gap-6">
        
        {/* Create Room Card */}
        <div className="bg-gray-900/40 backdrop-blur-xl border border-gray-800 rounded-2xl p-8 flex flex-col items-center text-center hover:border-indigo-500/50 transition-colors group">
          <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
            <Plus className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold mb-2">Create a New Room</h2>
          <p className="text-gray-400 mb-8 flex-1">
            Start a new private audio chat and invite others to join you.
          </p>
          <button
            onClick={handleCreateRoom}
            disabled={isCreating}
            className="w-full py-3 px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl shadow-[0_0_20px_rgba(79,70,229,0.3)] transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isCreating ? 'Creating...' : 'Create Room'}
          </button>
        </div>

        {/* Join Room Card */}
        <div className="bg-gray-900/40 backdrop-blur-xl border border-gray-800 rounded-2xl p-8 flex flex-col items-center text-center hover:border-emerald-500/50 transition-colors group">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
            <Hash className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold mb-2">Join a Room</h2>
          <p className="text-gray-400 mb-8 flex-1">
            Have an invite code? Enter it below to join an existing room.
          </p>
          
          <form onSubmit={handleJoinRoom} className="w-full">
            <div className="relative mb-4">
              <input
                type="text"
                value={joinRoomId}
                onChange={(e) => setJoinRoomId(e.target.value)}
                placeholder="e.g. ROOM-ABCDEF"
                className="w-full bg-gray-950 border border-gray-800 rounded-xl py-3 px-4 text-center font-mono text-lg placeholder-gray-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors uppercase"
              />
            </div>
            <button
              type="submit"
              disabled={isJoining || !joinRoomId.trim()}
              className="w-full py-3 px-6 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-xl shadow-[0_0_20px_rgba(5,150,105,0.3)] transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isJoining ? 'Joining...' : 'Join Room'}
            </button>
          </form>
        </div>

      </main>
      
      {error && (
        <div className="mt-8 bg-red-500/10 border border-red-500/30 text-red-400 px-6 py-3 rounded-xl max-w-md w-full text-center">
          {error}
        </div>
      )}

      {/* Success Modal */}
      {createdRoomId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 max-w-sm w-full shadow-2xl flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mb-6">
              <Check className="w-8 h-8 text-emerald-400" />
            </div>
            <h3 className="text-2xl font-bold text-white mb-2">Room Created!</h3>
            <p className="text-gray-400 mb-6">Share this code with your friends to let them join.</p>
            
            <div className="flex items-center w-full bg-gray-950 border border-gray-800 rounded-xl p-2 mb-6">
              <code className="flex-1 text-emerald-400 font-mono text-lg">{createdRoomId}</code>
              <button 
                onClick={() => {
                  navigator.clipboard.writeText(createdRoomId);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="p-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors text-gray-300 ml-2 relative"
                title="Copy Room ID"
              >
                {copied ? <Check className="w-5 h-5 text-emerald-400" /> : <Copy className="w-5 h-5" />}
              </button>
            </div>
            
            <button
              onClick={() => navigate(`/room/${createdRoomId}`)}
              className="w-full py-3 px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl shadow-[0_0_20px_rgba(79,70,229,0.3)] transition-all active:scale-95"
            >
              OK, Join Room
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export default Home;
