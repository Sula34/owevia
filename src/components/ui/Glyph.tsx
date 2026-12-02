import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type GlyphName =
  | 'home'
  | 'home-outline'
  | 'search'
  | 'search-outline'
  | 'card'
  | 'card-outline'
  | 'activity'
  | 'activity-outline'
  | 'person'
  | 'person-outline'
  | 'cash';

type GlyphProps = {
  name: GlyphName;
  color: string;
  size?: number;
};

export function Glyph({ name, color, size = 22 }: GlyphProps) {
  const filled = !name.endsWith('-outline') && name !== 'cash';
  const stroke = color;
  const fill = filled ? color : 'none';

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name.startsWith('home') ? (
        <Path
          d="M4 10.5 L12 4 L20 10.5 V20 A1.5 1.5 0 0 1 18.5 21.5 H14 V15 H10 V21.5 H5.5 A1.5 1.5 0 0 1 4 20 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
      ) : null}
      {name.startsWith('search') ? (
        <>
          <Circle cx="11" cy="11" r="6.2" fill={fill === color ? `${color}22` : 'none'} stroke={stroke} strokeWidth={1.8} />
          <Path d="M16 16 L20.2 20.2" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" />
        </>
      ) : null}
      {name.startsWith('card') ? (
        <>
          <Rect
            x="3"
            y="6"
            width="18"
            height="12"
            rx="2.2"
            fill={fill === color ? `${color}22` : 'none'}
            stroke={stroke}
            strokeWidth={1.8}
          />
          <Path d="M3 10 H21" stroke={stroke} strokeWidth={1.8} />
          {filled ? <Path d="M7 15 H11" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" /> : null}
        </>
      ) : null}
      {name.startsWith('activity') ? (
        <>
          <Path
            d="M7 3.8 H14.5 L20 9.3 V20.2 A1.6 1.6 0 0 1 18.4 21.8 H7 A1.6 1.6 0 0 1 5.4 20.2 V5.4 A1.6 1.6 0 0 1 7 3.8 Z"
            fill={fill === color ? `${color}22` : 'none'}
            stroke={stroke}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          <Path d="M14.2 3.8 V9.3 H20" fill="none" stroke={stroke} strokeWidth={1.8} strokeLinejoin="round" />
        </>
      ) : null}
      {name.startsWith('person') ? (
        <>
          <Circle cx="12" cy="8" r="3.4" fill={fill} stroke={stroke} strokeWidth={1.8} />
          <Path
            d="M5.2 19.4 C5.6 15.8 8.4 13.8 12 13.8 C15.6 13.8 18.4 15.8 18.8 19.4"
            fill="none"
            stroke={stroke}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
        </>
      ) : null}
      {name === 'cash' ? (
        <>
          <Rect x="3.5" y="6" width="17" height="12" rx="2" fill="none" stroke={stroke} strokeWidth={1.8} />
          <Path
            d="M12 9.1 C10.7 9.1 10.1 9.8 10.1 10.6 C10.1 12.9 13.9 11.5 13.9 13.4 C13.9 14.2 13.2 14.9 12 14.9 C10.7 14.9 10.1 14.2 10.1 13.6"
            fill="none"
            stroke={stroke}
            strokeWidth={1.7}
            strokeLinecap="round"
          />
          <Path d="M12 8.4 V9.1 M12 14.9 V15.6" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" />
        </>
      ) : null}
    </Svg>
  );
}
