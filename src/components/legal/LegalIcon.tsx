import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type LegalIconName =
  | 'privacy'
  | 'terms'
  | 'faq'
  | 'support'
  | 'delete-data'
  | 'delete-account';

type LegalIconProps = {
  name: LegalIconName;
  color: string;
  size?: number;
};

export function LegalIcon({ name, color, size = 22 }: LegalIconProps) {
  const stroke = color;
  const fill = `${color}22`;

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'privacy' ? (
        <>
          <Path
            d="M12 3 L19 6.5 V11.5 C19 16 15.8 19.2 12 20.5 C8.2 19.2 5 16 5 11.5 V6.5 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          <Path d="M9.5 12 L11.2 13.7 L15 9.8" fill="none" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" />
        </>
      ) : null}
      {name === 'terms' ? (
        <>
          <Rect x="5" y="3.5" width="14" height="17" rx="2" fill={fill} stroke={stroke} strokeWidth={1.8} />
          <Path d="M8.5 8 H15.5 M8.5 12 H15.5 M8.5 16 H12.5" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" />
        </>
      ) : null}
      {name === 'faq' ? (
        <>
          <Circle cx="12" cy="12" r="8.5" fill={fill} stroke={stroke} strokeWidth={1.8} />
          <Path
            d="M9.4 9.2 C9.4 7.9 10.5 7 12 7 C13.5 7 14.6 7.9 14.6 9.2 C14.6 10.5 13.5 11 12 11.5 V13"
            fill="none"
            stroke={stroke}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
          <Circle cx="12" cy="16.2" r="0.9" fill={stroke} />
        </>
      ) : null}
      {name === 'support' ? (
        <>
          <Rect x="3" y="5.5" width="18" height="13" rx="2.2" fill={fill} stroke={stroke} strokeWidth={1.8} />
          <Path d="M3 7.5 L12 13 L21 7.5" fill="none" stroke={stroke} strokeWidth={1.8} strokeLinejoin="round" />
        </>
      ) : null}
      {name === 'delete-data' ? (
        <>
          <Path
            d="M6.5 7.5 H17.5 M9 7.5 V5.8 H15 V7.5 M8 7.5 V18.2 H16 V7.5"
            fill="none"
            stroke={stroke}
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path d="M10 10.5 V15.5 M14 10.5 V15.5" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" />
        </>
      ) : null}
      {name === 'delete-account' ? (
        <>
          <Circle cx="12" cy="8.5" r="3.2" fill={fill} stroke={stroke} strokeWidth={1.8} />
          <Path
            d="M5.5 19 C6 15.8 8.6 14 12 14 C15.4 14 18 15.8 18.5 19"
            fill="none"
            stroke={stroke}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
          <Path d="M15.5 17.5 L18.5 20.5 M18.5 17.5 L15.5 20.5" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" />
        </>
      ) : null}
    </Svg>
  );
}
