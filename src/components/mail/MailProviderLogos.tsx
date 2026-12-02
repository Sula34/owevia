import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { AppText } from '@/components/ui/AppText';
import { Radii, Spacing } from '@/constants/theme';

type MarkProps = {
  size?: number;
};

export function GmailLogo({ size = 40 }: MarkProps) {
  const s = 48;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${s} ${s}`} accessibilityLabel="Gmail">
      <Rect width={s} height={s} rx={10} fill="#FFFFFF" />
      <Path fill="#4CAF50" d="M41.5 16.2 37 18.8 33 23.5V38h7.2c1.3 0 2.3-1 2.3-2.3V16.2z" />
      <Path fill="#1E88E5" d="M6.5 16.2 11 18.5 15 23.5V38H7.8C6.5 38 5.5 37 5.5 35.7V16.2z" />
      <Path fill="#E53935" d="M33 11.8 24 18.6 15 11.8 14 16.8 15 23.5 24 30.6 33 23.5 34 16.8z" />
      <Path fill="#C62828" d="M6.5 13V16.2L15 23.5V11.8l-2.7-2.5c-.9-.7-2.2-.5-2.8.4L6.5 13z" />
      <Path fill="#FBC02D" d="M41.5 13V16.2L33 23.5V11.8l2.7-2.5c.9-.7 2.2-.5 2.8.4L41.5 13z" />
    </Svg>
  );
}

export function OutlookLogo({ size = 40 }: MarkProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityLabel="Outlook">
      <Rect width="48" height="48" rx="10" fill="#0F6CBD" />
      <Path
        fill="#FFFFFF"
        d="M20.2 16.2h18.1c1 0 1.8.8 1.8 1.8v12c0 1-.8 1.8-1.8 1.8H20.2V16.2z"
        opacity={0.95}
      />
      <Path
        fill="#C7E0F4"
        d="M20.2 18.4 38.4 28.2V18c0-.4-.3-.8-.8-.8H20.2v1.2z"
      />
      <Path fill="#185ABD" d="M20.2 29.8 38.4 20v10c0 .5-.4.8-.8.8H20.2v-1z" />
      <Rect x="6.5" y="12.5" width="22" height="23" rx="3.2" fill="#28A8EA" />
      <Circle cx="17.5" cy="24" r="6.4" fill="none" stroke="#FFFFFF" strokeWidth="2.4" />
    </Svg>
  );
}

export function HotmailLogo({ size = 40 }: MarkProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityLabel="Hotmail">
      <Rect width="48" height="48" rx="10" fill="#F25022" />
      <Path fill="#FFFFFF" d="M19.2 7.4h2.2v3.8h5.2V7.4h2.2v9h-2.2v-3.8h-5.2v3.8h-2.2v-9z" />
      <Path
        fill="#FFFFFF"
        d="M8.6 19.2h30.8c1 0 1.8.8 1.8 1.8v12.4c0 1-.8 1.8-1.8 1.8H8.6c-1 0-1.8-.8-1.8-1.8V21c0-1 .8-1.8 1.8-1.8z"
      />
      <Path d="M7.2 20.4 24 30.6 40.8 20.4" fill="none" stroke="#F25022" strokeWidth="2.4" strokeLinejoin="round" />
    </Svg>
  );
}

export function YahooLogo({ size = 40 }: MarkProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityLabel="Yahoo Mail">
      <Rect width="48" height="48" rx="10" fill="#6001D2" />
      <Path
        fill="#FFFFFF"
        d="M14.2 12.8h6.4l3.4 8.4 3.4-8.4h6.4l-7.4 16.2V35.2h-4.8V29L14.2 12.8z"
      />
      <Circle cx="35.4" cy="33.4" r="2.15" fill="#FFFFFF" />
    </Svg>
  );
}

export function MailProviderStrip({ size = 28 }: { size?: number }) {
  return (
    <View style={styles.strip} accessibilityLabel="Gmail, Outlook, Hotmail, and Yahoo Mail">
      <GmailLogo size={size} />
      <OutlookLogo size={size} />
      <HotmailLogo size={size} />
      <YahooLogo size={size} />
    </View>
  );
}

export function MailProviderHero({
  provider,
}: {
  provider: 'gmail' | 'outlook' | 'yahoo';
}) {
  if (provider === 'gmail') {
    return (
      <View style={styles.hero}>
        <GmailLogo size={72} />
        <AppText variant="caption" color="textSecondary">
          Gmail
        </AppText>
      </View>
    );
  }
  if (provider === 'yahoo') {
    return (
      <View style={styles.hero}>
        <YahooLogo size={72} />
        <AppText variant="caption" color="textSecondary">
          Yahoo Mail
        </AppText>
      </View>
    );
  }
  return (
    <View style={styles.heroCluster}>
      <View style={styles.hero}>
        <OutlookLogo size={64} />
        <AppText variant="caption" color="textSecondary">
          Outlook
        </AppText>
      </View>
      <View style={styles.hero}>
        <HotmailLogo size={64} />
        <AppText variant="caption" color="textSecondary">
          Hotmail
        </AppText>
      </View>
    </View>
  );
}

export function MailProviderRowIcons({
  provider,
}: {
  provider: 'gmail' | 'outlook' | 'yahoo';
}) {
  if (provider === 'gmail') return <GmailLogo size={40} />;
  if (provider === 'yahoo') return <YahooLogo size={40} />;
  return (
    <View style={styles.pair}>
      <OutlookLogo size={40} />
      <View style={styles.overlap}>
        <HotmailLogo size={40} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  hero: {
    alignItems: 'center',
    gap: 8,
  },
  heroCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.lg,
  },
  pair: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  overlap: {
    marginLeft: -8,
    borderRadius: Radii.md,
  },
});
