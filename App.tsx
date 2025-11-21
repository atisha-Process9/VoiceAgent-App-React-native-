import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, StyleSheet, View, Image } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ElevenLabsProvider } from '@elevenlabs/react-native';
import { Conversation } from './src/components/Conversation';

// You'll need to download the logo and add it to assets/images
// For now, we'll use a placeholder or remove it
const LOGO_URL = 'https://process9.com/wp-content/uploads/2020/07/site-black-logo.png';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ElevenLabsProvider>
        <SafeAreaView style={styles.container}>
        <StatusBar style="auto" />
        
        {/* Header with Logo */}
        <View style={styles.header}>
          <Image
            source={{ uri: LOGO_URL }}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        {/* Main Content */}
        <View style={styles.content}>
          <Conversation />
        </View>
      </SafeAreaView>
      </ElevenLabsProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    paddingTop: 50,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  logo: {
    width: 180,
    height: 60,
  },
  content: {
    flex: 1,
    width: '100%',
  },
});
