import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Linking } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { OweviaAvatar } from '@/components/ask/OweviaAvatar';
import { TypingIndicator } from '@/components/ask/TypingIndicator';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { TrustStrip } from '@/components/ui/SectionHeader';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { track } from '@/lib/analytics';
import { useMotionProfile } from '@/lib/motion';
import { askOwevia, clearAssistantChat, loadAssistantMessages } from '@/services/recovery';

const SUGGESTIONS = [
  'What did you find?',
  'What should I do next?',
  'Which opportunity is largest?',
  'Write a recovery request',
];

export default function AskScreen() {
  const theme = useTheme();
  const { reducedMotion } = useMotionProfile();
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [lastQuestion, setLastQuestion] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<{ id: string; role: 'user' | 'assistant'; content: string }[]>([]);

  useEffect(() => {
    track('ai_chat_started');
    void loadAssistantMessages()
      .then((rows) => setMessages(rows.map((row) => ({ id: row.id, role: row.role, content: row.content }))))
      .catch(() => undefined);
  }, []);

  const send = async (text: string) => {
    const next = text.trim();
    if (next.length < 3 || busy) return;
    setBusy(true);
    setError(null);
    setQuestion('');
    setLastQuestion(next);
    track('ai_chat_question');
    setMessages((current) => [...current, { id: `local-${Date.now()}`, role: 'user', content: next }]);
    try {
      const result = await askOwevia(next);
      setMessages((current) => [...current, { id: `ans-${Date.now()}`, role: 'assistant', content: result.answer }]);
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Try again.';
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  const lastAssistant = [...messages].reverse().find((item) => item.role === 'assistant');

  return (
    <Screen scroll keyboard edges={['left', 'right']} contentContainerStyle={styles.content}>
      <AppText variant="title">Ask OWEVIA</AppText>
      <TrustStrip />

      {messages.length === 0 ? (
        <View style={styles.suggestions}>
          {SUGGESTIONS.map((item) => (
            <Pressable
              key={item}
              accessibilityRole="button"
              onPress={() => void send(item)}
              style={[styles.chip, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
              <AppText variant="caption">{item}</AppText>
            </Pressable>
          ))}
        </View>
      ) : null}

      {messages.map((item, index) => {
        const isUser = item.role === 'user';
        const bubble = (
          <View style={[styles.row, { alignSelf: isUser ? 'flex-end' : 'flex-start' }]}>
            {!isUser ? <OweviaAvatar size={28} /> : null}
            <View
              style={[
                styles.bubble,
                {
                  backgroundColor: isUser ? theme.primary : theme.surface,
                  borderColor: isUser ? theme.primary : theme.border,
                },
              ]}>
              <AppText variant="body" style={{ color: isUser ? theme.primaryText : theme.text }}>
                {item.content}
              </AppText>
            </View>
          </View>
        );
        if (reducedMotion) return <View key={item.id}>{bubble}</View>;
        return (
          <Animated.View key={item.id} entering={FadeInDown.delay(index * 40).duration(280)}>
            {bubble}
          </Animated.View>
        );
      })}

      {busy ? <TypingIndicator /> : null}

      {error ? (
        <AppText variant="caption" color="danger">
          {error}
        </AppText>
      ) : null}

      <View style={[styles.composer, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <TextInput
          value={question}
          onChangeText={setQuestion}
          placeholder="Ask about your recoveries"
          placeholderTextColor={theme.textTertiary}
          style={[styles.input, { color: theme.text }]}
          editable={!busy}
          onSubmitEditing={() => void send(question)}
          returnKeyType="send"
          accessibilityLabel="Ask OWEVIA question"
          multiline
        />
        <Button label={busy ? 'Thinking…' : 'Send'} loading={busy} onPress={() => void send(question)} />
      </View>

      {lastAssistant ? (
        <Button
          label="Copy last answer"
          variant="secondary"
          onPress={() => {
            void Clipboard.setStringAsync(lastAssistant.content);
          }}
        />
      ) : null}
      {error && lastQuestion ? <Button label="Retry" variant="secondary" onPress={() => void send(lastQuestion)} /> : null}
      <Button
        label="Clear chat"
        variant="ghost"
        onPress={() => {
          Alert.alert('Clear chat', 'This deletes Ask OWEVIA history stored for your account.', [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Clear',
              style: 'destructive',
              onPress: () => {
                void clearAssistantChat()
                  .then(() => {
                    setMessages([]);
                    setError(null);
                  })
                  .catch((caught) => {
                    Alert.alert('Could not clear chat', caught instanceof Error ? caught.message : 'Try again.');
                  });
              },
            },
          ]);
        }}
      />
      <Button
        label="Report incorrect answer"
        variant="ghost"
        onPress={() => {
          void Linking.openURL(
            'mailto:hello@owevia.app?subject=Incorrect%20Ask%20OWEVIA%20answer&body=Describe%20what%20was%20wrong.%20Do%20not%20include%20full%20email%20contents.',
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: Spacing.sm,
    paddingBottom: 36,
    gap: Spacing.md,
  },
  suggestions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    borderRadius: Radii.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderWidth: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.sm,
    maxWidth: '100%',
  },
  bubble: {
    maxWidth: '82%',
    borderRadius: Radii.lg,
    padding: Spacing.md,
    borderWidth: 1,
  },
  composer: {
    gap: Spacing.sm,
    borderWidth: 1,
    borderRadius: Radii.xl,
    padding: Spacing.md,
    marginTop: Spacing.sm,
  },
  input: {
    minHeight: 44,
    maxHeight: 120,
    fontSize: 16,
  },
});
