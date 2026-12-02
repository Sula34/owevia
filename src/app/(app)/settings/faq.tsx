import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { Spacing } from '@/constants/theme';
import { FAQ_ITEMS } from '@/content/faq';
import { LEGAL_CONTACT } from '@/content/legal-contact';
import { useMotionProfile } from '@/lib/motion';

function FaqCard({ question, answer, index }: { question: string; answer: string; index: number }) {
  const { reducedMotion } = useMotionProfile();

  const card = (
    <Card>
      <AppText variant="bodyStrong">{question}</AppText>
      <AppText variant="caption" color="textSecondary" style={styles.answer}>
        {answer}
      </AppText>
    </Card>
  );

  if (reducedMotion) return card;

  return (
    <Animated.View entering={FadeInDown.delay(index * 40).duration(300)}>
      {card}
    </Animated.View>
  );
}

export default function FaqScreen() {
  return (
    <Screen scroll edges={['left', 'right']} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <AppText variant="title">FAQ & Help</AppText>
        <AppText variant="caption" color="textSecondary">
          Common questions about OWEVIA, Gmail, recoveries, and your account.
        </AppText>
      </View>

      {FAQ_ITEMS.map((item, index) => (
        <FaqCard key={item.question} question={item.question} answer={item.answer} index={index} />
      ))}

      <Card>
        <AppText variant="bodyStrong">Still need help?</AppText>
        <AppText variant="caption" color="textSecondary" style={styles.answer}>
          Email OWEVIA Support at {LEGAL_CONTACT.supportEmail}. Include your account email and a short description of the issue.
        </AppText>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: Spacing.sm,
    paddingBottom: 48,
    gap: Spacing.md,
  },
  header: {
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  answer: {
    marginTop: Spacing.sm,
    lineHeight: 21,
  },
});
