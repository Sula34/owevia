import Svg, { Path } from 'react-native-svg';

type IconProps = {
  color?: string;
  size?: number;
};

export function AppleLogo({ color = '#FFFFFF', size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden>
      <Path
        fill={color}
        d="M16.72 12.86c0-2.58 2.11-3.82 2.2-3.88-1.2-1.76-3.07-2-3.73-2.02-1.59-.16-3.1.93-3.91.93-.8 0-2.05-.91-3.37-.89-1.73.03-3.33 1.01-4.22 2.56-1.8 3.12-.46 7.74 1.29 10.27.86 1.24 1.88 2.63 3.23 2.58 1.3-.05 1.79-.84 3.35-.84 1.57 0 2.01.84 3.38.81 1.4-.02 2.28-1.26 3.13-2.51.98-1.43 1.39-2.82 1.41-2.89-.03-.01-2.71-1.04-2.76-4.12zM14.65 5.7c.71-.87 1.2-2.07 1.07-3.27-1.03.04-2.28.69-3.02 1.55-.66.77-1.25 2-1.09 3.18 1.15.09 2.33-.59 3.04-1.46z"
      />
    </Svg>
  );
}

export function GoogleLogo({ size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden>
      <Path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.46c-.28 1.5-1.12 2.77-2.39 3.62v3.01h3.87c2.26-2.08 3.55-5.15 3.55-8.66z"
      />
      <Path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.08 7.95-2.92l-3.87-3.01c-1.08.72-2.45 1.16-4.08 1.16-3.14 0-5.8-2.12-6.75-4.97H1.26v3.11C3.24 21.3 7.31 24 12 24z"
      />
      <Path
        fill="#FBBC05"
        d="M5.25 14.26c-.24-.72-.38-1.49-.38-2.26s.14-1.54.38-2.26V6.63H1.26C.46 8.22 0 10.06 0 12s.46 3.78 1.26 5.37l3.99-3.11z"
      />
      <Path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.24 2.7 1.26 6.63l3.99 3.11C6.2 6.87 8.86 4.75 12 4.75z"
      />
    </Svg>
  );
}

export function MailLogo({ color = '#FFFFFF', size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityElementsHidden>
      <Path
        d="M4.2 6.2 H19.8 A1.7 1.7 0 0 1 21.5 7.9 V16.6 A1.7 1.7 0 0 1 19.8 18.3 H4.2 A1.7 1.7 0 0 1 2.5 16.6 V7.9 A1.7 1.7 0 0 1 4.2 6.2 Z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <Path
        d="M3.4 7.4 L12 13.1 L20.6 7.4"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
