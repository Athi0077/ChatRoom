import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { RTCView } from 'react-native-webrtc';
import useAuthStore from '../store/useAuthStore';
import useWebRTC from '../hooks/useWebRTC';
import axios from 'axios';

const API_URL = 'https://chatroom-3d5h.onrender.com/api/rooms';

export default function RoomScreen({ route, navigation }) {
  const { roomId } = route.params;
  const { user } = useAuthStore();
  
  const [roomData, setRoomData] = useState(null);
  const [chatMessage, setChatMessage] = useState('');
  
  const { 
    participants, 
    messages, 
    isMuted, 
    error,
    toggleMute, 
    sendMessage, 
    kickUser, 
    endRoom,
    remoteStreams
  } = useWebRTC(roomId, user);

  useEffect(() => {
    if (error) {
      Alert.alert('Notice', error, [{ text: 'OK', onPress: () => navigation.goBack() }]);
    }
  }, [error]);

  useEffect(() => {
    const fetchRoom = async () => {
      try {
        const res = await axios.get(`${API_URL}/${roomId}`);
        setRoomData(res.data.room);
      } catch (err) {
        console.error(err);
      }
    };
    fetchRoom();
  }, [roomId]);

  const handleSendMessage = () => {
    if (!chatMessage.trim()) return;
    sendMessage(chatMessage);
    setChatMessage('');
  };

  const isCreator = roomData?.createdBy === user?.name;

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-gray-950"
    >
      {/* Hidden RTCViews for Audio */}
      {Object.entries(remoteStreams).map(([socketId, stream]) => (
        stream && <RTCView key={socketId} streamURL={stream.toURL()} style={{ display: 'none' }} />
      ))}

      {/* Header */}
      <View className="pt-12 pb-4 px-6 bg-gray-900 border-b border-gray-800 flex-row justify-between items-center">
        <View>
          <Text className="text-white font-bold text-lg">Room: {roomId}</Text>
          <View className="bg-emerald-500/20 px-2 py-0.5 rounded self-start mt-1">
             <Text className="text-emerald-400 text-xs">Live Voice</Text>
          </View>
        </View>
        <View className="flex-row items-center">
          <TouchableOpacity 
            onPress={toggleMute}
            className={`mr-3 p-3 rounded-full ${isMuted ? 'bg-red-500/20' : 'bg-indigo-500/20'}`}
          >
            <Text className={isMuted ? 'text-red-400 font-bold' : 'text-indigo-400 font-bold'}>
              {isMuted ? 'Muted' : 'Mic On'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={() => navigation.goBack()}
            className="bg-gray-800 p-3 rounded-full"
          >
            <Text className="text-red-400 font-bold">Leave</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View className="flex-1 p-4">
        {/* Participants Area */}
        <View className="h-1/3 mb-4">
          <Text className="text-gray-400 font-medium mb-2">Participants</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row">
             <View className="bg-gray-900 border border-indigo-500/30 rounded-2xl p-4 mr-3 w-32 h-32 items-center justify-center">
               <View className="w-12 h-12 bg-indigo-500/20 rounded-full items-center justify-center mb-2">
                 <Text className="text-indigo-400 font-bold text-lg">{user?.name?.charAt(0)}</Text>
               </View>
               <Text className="text-white text-center font-medium">{user?.name}</Text>
             </View>

             {participants.map(p => (
               <View key={p.socketId} className="bg-gray-900 border border-gray-800 rounded-2xl p-4 mr-3 w-32 h-32 items-center justify-center relative">
                 <View className="w-12 h-12 bg-emerald-500/20 rounded-full items-center justify-center mb-2">
                   <Text className="text-emerald-400 font-bold text-lg">{p.name?.charAt(0)}</Text>
                 </View>
                 <Text className="text-white text-center font-medium">{p.name}</Text>
                 {isCreator && (
                   <TouchableOpacity 
                     onPress={() => kickUser(p.socketId)}
                     className="absolute top-2 right-2 bg-red-500/20 p-1 rounded"
                   >
                     <Text className="text-red-400 text-xs">Kick</Text>
                   </TouchableOpacity>
                 )}
               </View>
             ))}
          </ScrollView>
          
          {isCreator && (
            <TouchableOpacity onPress={endRoom} className="bg-red-500/10 py-2 rounded-xl border border-red-500/20 mt-2 items-center">
              <Text className="text-red-400 font-medium">End Room for All</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Chat Area */}
        <View className="flex-1 bg-gray-900 rounded-3xl border border-gray-800 overflow-hidden">
          <ScrollView className="flex-1 p-4">
            {messages.map((msg, i) => {
              const isMe = msg.sender.name === user.name;
              return (
                <View key={i} className={`mb-3 ${isMe ? 'items-end' : 'items-start'}`}>
                  <Text className="text-gray-500 text-xs mb-1 ml-1">{msg.sender.name}</Text>
                  <View className={`px-4 py-2 rounded-2xl max-w-[80%] ${isMe ? 'bg-indigo-600 rounded-br-none' : 'bg-gray-800 rounded-bl-none'}`}>
                    <Text className="text-white">{msg.text}</Text>
                  </View>
                </View>
              );
            })}
          </ScrollView>
          <View className="p-3 bg-gray-900 border-t border-gray-800 flex-row">
            <TextInput
              value={chatMessage}
              onChangeText={setChatMessage}
              placeholder="Type a message..."
              placeholderTextColor="#6b7280"
              className="flex-1 bg-gray-950 border border-gray-800 rounded-full px-4 py-2 text-white mr-2"
            />
            <TouchableOpacity onPress={handleSendMessage} className="bg-indigo-600 px-5 rounded-full items-center justify-center">
              <Text className="text-white font-bold">Send</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
