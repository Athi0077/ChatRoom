import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert } from 'react-native';
import axios from 'axios';
import useAuthStore from '../store/useAuthStore';

const API_URL = 'https://chatroom-3d5h.onrender.com/api/rooms';

export default function HomeScreen({ navigation }) {
  const { user, logout } = useAuthStore();
  const [rooms, setRooms] = useState([]);
  const [newRoomName, setNewRoomName] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRooms();
  }, []);

  const fetchRooms = async () => {
    try {
      const res = await axios.get(API_URL);
      setRooms(res.data.rooms);
    } catch (error) {
      console.error('Failed to fetch rooms', error);
    } finally {
      setLoading(false);
    }
  };

  const createRoom = async () => {
    if (!newRoomName.trim()) return;
    try {
      const res = await axios.post(API_URL, { name: newRoomName, createdBy: user.name });
      setRooms([...rooms, res.data.room]);
      setNewRoomName('');
    } catch (error) {
      Alert.alert('Error', 'Failed to create room');
    }
  };

  const deleteRoom = async (roomId) => {
    try {
      await axios.delete(`${API_URL}/${roomId}`);
      setRooms(rooms.filter(r => r.roomId !== roomId));
    } catch (error) {
      Alert.alert('Error', 'Failed to delete room');
    }
  };

  return (
    <View className="flex-1 bg-gray-950 pt-12 px-6">
      <View className="flex-row justify-between items-center mb-8">
        <View>
          <Text className="text-2xl font-bold text-white">EchoRoom</Text>
          <Text className="text-gray-400">Welcome, {user?.name}</Text>
        </View>
        <TouchableOpacity onPress={logout} className="bg-gray-800 px-4 py-2 rounded-xl">
          <Text className="text-gray-300 font-medium">Log out</Text>
        </TouchableOpacity>
      </View>

      <View className="bg-gray-900 p-6 rounded-3xl border border-gray-800 mb-6">
        <Text className="text-lg font-semibold text-white mb-4">Create a New Room</Text>
        <View className="flex-row items-center space-x-3">
          <TextInput
            className="flex-1 bg-gray-950 border border-gray-800 rounded-xl px-4 py-3 text-white"
            placeholder="Room Name"
            placeholderTextColor="#6b7280"
            value={newRoomName}
            onChangeText={setNewRoomName}
          />
          <TouchableOpacity 
            onPress={createRoom}
            className="bg-indigo-600 px-6 py-3 rounded-xl ml-3"
          >
            <Text className="text-white font-semibold">Create</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text className="text-lg font-semibold text-white mb-4">Active Rooms</Text>
      
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {rooms.length === 0 && !loading ? (
          <Text className="text-gray-500 text-center mt-10">No active rooms found.</Text>
        ) : (
          rooms.map(room => (
            <View key={room.roomId} className="bg-gray-900 border border-gray-800 rounded-2xl p-5 mb-4 flex-row justify-between items-center">
              <View className="flex-1">
                <Text className="text-white font-semibold text-lg">{room.name}</Text>
                <Text className="text-gray-400 text-sm mt-1">Host: {room.createdBy}</Text>
              </View>
              <View className="flex-row items-center space-x-2">
                {room.createdBy === user?.name && (
                  <TouchableOpacity onPress={() => deleteRoom(room.roomId)} className="bg-red-500/20 px-3 py-2 rounded-lg mr-2">
                    <Text className="text-red-400 text-sm font-medium">Delete</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity 
                  onPress={() => navigation.navigate('Room', { roomId: room.roomId })}
                  className="bg-emerald-600 px-5 py-2 rounded-lg"
                >
                  <Text className="text-white font-medium text-sm">Join</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}
