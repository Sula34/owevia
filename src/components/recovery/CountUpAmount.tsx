import { AppText } from '@/components/ui/AppText';
import { useCountUp } from '@/hooks/use-count-up';
import { formatCurrency, formatSignedCurrency } from '@/lib/format';
import { useMotionProfile } from '@/lib/motion';
import type { TextProps } from 'react-native';

type CountUpAmountProps = Omit<TextProps, 'children'> & {
  value: number;
  signed?: boolean;
  durationMs?: number;
};

export function CountUpAmount({ value, signed = false, durationMs = 900, ...rest }: CountUpAmountProps) {
  const { reducedMotion } = useMotionProfile();
  const amount = useCountUp(value, { durationMs, enabled: !reducedMotion });
  const formatted = signed ? formatSignedCurrency(amount) : formatCurrency(amount);

  return (
    <AppText variant="amount" {...rest}>
      {formatted}
    </AppText>
  );
}
