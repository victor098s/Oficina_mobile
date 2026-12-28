import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from './src/context/AppContext';
import AppNavigator from './src/navigation/AppNavigator';
import ToastHost from './src/components/ToastHost';

function Shell() {
  const { themeName } = useApp();
  return (
    <>
      <StatusBar
        style={themeName === 'light' ? 'dark' : 'light'}
        backgroundColor={themeName === 'light' ? '#F3F6FA' : '#111318'}
        translucent={false}
      />
      <AppNavigator />
      <ToastHost />
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <Shell />
      </AppProvider>
    </SafeAreaProvider>
  );
}
