import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

export function GemPinIcon({ size = 32, selected = false }: { size?: number; selected?: boolean }) {
  const height = Math.round(size * 1.15);
  return (
    <Svg width={size} height={height} viewBox="0 0 40 46" fill="none">
      <Defs>
        <LinearGradient id="pinBody" x1="8" y1="2" x2="32" y2="42" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#ff6ac8" />
          <Stop offset="52%" stopColor="#f5389c" />
          <Stop offset="100%" stopColor="#9f1d82" />
        </LinearGradient>
        <LinearGradient
          id="heartFace"
          x1="12"
          y1="11"
          x2="28"
          y2="27"
          gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#fff0fa" />
          <Stop offset="55%" stopColor="#f7b3e6" />
          <Stop offset="100%" stopColor="#c97be8" />
        </LinearGradient>
      </Defs>

      {/* 2D faceted map pin body */}
      <Path
        d="M20 2C11.16 2 4 9.16 4 18C4 28.5 16.3 39.8 19.05 42.9C19.55 43.46 20.45 43.46 20.95 42.9C23.7 39.8 36 28.5 36 18C36 9.16 28.84 2 20 2Z"
        fill="url(#pinBody)"
        stroke={selected ? '#ffffff' : '#ffb8e6'}
        strokeWidth={selected ? 2.4 : 1.5}
      />

      {/* Subtle 2D top-left facet highlight */}
      <Path
        d="M20 3.6C12.3 3.6 6.2 9.7 6.2 17.4C6.2 21.8 8.3 26.2 11.4 30.2C9.6 25.4 9.4 19.2 11.9 13.8C14.1 9 18.7 5.8 23.6 4.1C22.4 3.8 21.2 3.6 20 3.6Z"
        fill="#ffffff"
        fillOpacity={0.22}
      />

      {/* 2D faceted heart gem */}
      <Path
        d="M20 26.6L13.3 20.2C10.9 17.9 10.9 14.1 13.2 11.8C15.3 9.7 18.5 10 20 12.4C21.5 10 24.7 9.7 26.8 11.8C29.1 14.1 29.1 17.9 26.7 20.2L20 26.6Z"
        fill="url(#heartFace)"
        stroke="#ffffff"
        strokeWidth={1.1}
        strokeLinejoin="round"
      />
      <Path d="M20 12.4L16.2 16.5L20 26.6L23.8 16.5L20 12.4Z" fill="#ffffff" fillOpacity={0.28} />
    </Svg>
  );
}
