import React, { useState, useCallback, useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, Platform } from 'react-native';
import { useConversation } from '@elevenlabs/react-native';
import { PermissionsAndroid } from 'react-native';
import Orb from './ui/Orb';
import type { TranscriptMessage } from '../types';

// Replace with your actual agent ID
const AGENT_ID = 'agent_1501k9eyjbbgfz6rw0hwprh0zt8f';

export function Conversation() {
  const [transcripts, setTranscripts] = useState<TranscriptMessage[]>([]);
  const scrollViewRef = useRef<ScrollView>(null);

  const conversation = useConversation({
    onConnect: () => {
      console.log('✅ Connected');
      setTranscripts([]);
    },
    onDisconnect: () => {
      console.log('❌ Disconnected');
    },
    onMessage: (message: { message: string; source: string }) => {
      console.log('🗣️ Message:', message);
      
      if (message.message && message.source) {
        const role = message.source === 'ai' ? 'assistant' : message.source;
        
        // Clean XML-like tags
        let cleanedContent = message.message.replace(/<[^>]+>/g, '').trim();
        
        const transcriptMsg: TranscriptMessage = {
          role: role as 'user' | 'assistant',
          content: cleanedContent,
          timestamp: new Date(),
        };
        
        setTranscripts((prev) => [...prev, transcriptMsg]);
      }
    },
    onError: (error) => {
      console.error('⚠️ Error:', error);
      const errorMessage = typeof error === 'string' ? error : (error as any)?.message || 'An error occurred';
      Alert.alert('Error', errorMessage);
    },
  });

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollViewRef.current && transcripts.length > 0) {
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [transcripts]);

  // Request microphone permission
  const requestMicrophonePermission = async (): Promise<boolean> => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
          {
            title: 'Microphone Permission',
            message: 'This app needs microphone access to enable voice conversations.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.warn(err);
        return false;
      }
    }
    return true; // iOS handles this via Info.plist
  };

  const startConversation = useCallback(async () => {
    try {
      // Request permission first
      const hasPermission = await requestMicrophonePermission();
      if (!hasPermission) {
        Alert.alert('Permission Denied', 'Microphone permission is required for voice conversations.');
        return;
      }

      await conversation.startSession({
        agentId: 'agent_8501kajeexpnfa39c3j9h0nbrepc',
        userId: 'test-user-1',
      });
    } catch (error: any) {
      console.error('Failed to start conversation:', error);
      Alert.alert('Error', error.message || 'Could not start conversation');
    }
  }, [conversation]);

  const stopConversation = useCallback(async () => {
    try {
      await conversation.endSession();
    } catch (error: any) {
      console.error('Failed to stop conversation:', error);
      Alert.alert('Error', 'Could not stop conversation');
    }
  }, [conversation]);

  return (
    <View style={styles.container}>
      {/* Orb Visualization */}
      <View style={styles.orbContainer}>
        <Orb 
          hue={0}
          hoverIntensity={0.5}
          rotateOnHover={true}
          forceHoverState={false}
          isSpeaking={conversation.isSpeaking}
          isListening={conversation.status === 'connected' && !conversation.isSpeaking}
        />
      </View>

      {/* Voice Controls */}
      <View style={styles.controlsContainer}>
        <View style={styles.buttonRow}>
          <TouchableOpacity
            onPress={startConversation}
            disabled={conversation.status === 'connected'}
            style={[
              styles.button,
              styles.startButton,
              conversation.status === 'connected' && styles.buttonDisabled,
            ]}
          >
            <Text style={styles.buttonText}>Start Conversation</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={stopConversation}
            disabled={conversation.status !== 'connected'}
            style={[
              styles.button,
              styles.stopButton,
              conversation.status !== 'connected' && styles.buttonDisabled,
            ]}
          >
            <Text style={styles.buttonText}>Stop Conversation</Text>
          </TouchableOpacity>
        </View>

        {/* Status Display */}
        <View style={styles.statusContainer}>
          <Text style={styles.statusText}>
            Status: <Text style={styles.statusValue}>{conversation.status}</Text>
          </Text>
          {conversation.status === 'connected' && (
            <Text style={styles.statusText}>
              Agent is <Text style={styles.statusValue}>
                {conversation.isSpeaking ? 'speaking' : 'listening'}
              </Text>
            </Text>
          )}
        </View>
      </View>

      {/* Transcripts */}
      {transcripts.length > 0 && (
        <View style={styles.transcriptContainer}>
          <Text style={styles.transcriptTitle}>Conversation Transcript</Text>
          <ScrollView 
            ref={scrollViewRef}
            style={styles.transcriptScroll}
            contentContainerStyle={styles.transcriptContent}
          >
            {transcripts.map((message, index) => (
              <View
                key={index}
                style={[
                  styles.messageContainer,
                  message.role === 'user' ? styles.userMessage : styles.assistantMessage,
                ]}
              >
                <Text
                  style={[
                    styles.messageText,
                    message.role === 'user' ? styles.userMessageText : styles.assistantMessageText,
                  ]}
                >
                  {message.content}
                </Text>
                <Text style={styles.timestamp}>
                  {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    padding: 20,
  },
  orbContainer: {
    marginVertical: 10,
    justifyContent: 'center',
    alignItems: 'center',
    width: 200,
    height: 200,
  },
  controlsContainer: {
    width: '100%',
    alignItems: 'center',
    marginTop: 20,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  button: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    minWidth: 150,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  startButton: {
    backgroundColor: '#9C43FF', // Purple from orb
  },
  stopButton: {
    backgroundColor: '#4CC2E9', // Blue from orb
  },
  buttonDisabled: {
    backgroundColor: '#B8A0D9', // Muted purple
    opacity: 0.6,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  statusContainer: {
    alignItems: 'center',
    gap: 8,
  },
  statusText: {
    fontSize: 14,
    color: '#4a4a4a',
  },
  statusValue: {
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  transcriptContainer: {
    width: '100%',
    marginTop: 30,
    maxHeight: 300,
  },
  transcriptTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#4a4a4a',
    marginBottom: 12,
  },
  transcriptScroll: {
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  transcriptContent: {
    padding: 16,
  },
  messageContainer: {
    maxWidth: '85%',
    padding: 12,
    borderRadius: 16,
    marginBottom: 12,
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#F28B00',
  },
  assistantMessage: {
    alignSelf: 'flex-start',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  messageText: {
    fontSize: 14,
  },
  userMessageText: {
    color: '#ffffff',
  },
  assistantMessageText: {
    color: '#333333',
  },
  timestamp: {
    fontSize: 11,
    marginTop: 4,
    opacity: 0.7,
  },
});

