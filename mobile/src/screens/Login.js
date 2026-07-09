import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import useAuthStore from '../store/useAuthStore';

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const login = useAuthStore(state => state.login);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    const res = await login(email, password);
    if (!res.success) {
      Alert.alert('Login Failed', res.error);
    }
  };

  return (
    <View className="flex-1 items-center justify-center bg-gray-950 px-6">
      <View className="w-full bg-gray-900 rounded-3xl p-8 border border-gray-800">
        <Text className="text-3xl font-bold text-white mb-2">Welcome Back</Text>
        <Text className="text-gray-400 mb-8">Sign in to continue to EchoRoom</Text>

        <View className="space-y-4">
          <View>
            <Text className="text-sm font-medium text-gray-300 mb-1.5">Email</Text>
            <TextInput
              className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-3.5 text-white"
              placeholder="Enter your email"
              placeholderTextColor="#6b7280"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
          </View>

          <View>
            <Text className="text-sm font-medium text-gray-300 mb-1.5 mt-4">Password</Text>
            <TextInput
              className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-3.5 text-white"
              placeholder="Enter your password"
              placeholderTextColor="#6b7280"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
          </View>

          <TouchableOpacity 
            className="w-full bg-indigo-600 rounded-xl py-4 items-center mt-6"
            onPress={handleLogin}
          >
            <Text className="text-white font-semibold text-base">Sign In</Text>
          </TouchableOpacity>
        </View>

        <View className="flex-row justify-center mt-6">
          <Text className="text-gray-400">Don't have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
            <Text className="text-indigo-400 font-medium">Sign up</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
