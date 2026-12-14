import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';

/**
 * Delicate botanical leaf line-art watermark inspired by the MOYA editorial aesthetic.
 */
export function BotanicalWatermark({ color, opacity = 0.14, size = 120, style }) {
  const { colors } = useTheme();
  const stroke = color || colors.primary;

  return (
    <View style={[{ pointerEvents: 'none' }, style]}>
      <Svg width={size} height={size} viewBox="0 0 120 120" fill="none">
        <Path
          d="M 22 108 C 44 82, 68 54, 96 18"
          stroke={stroke}
          strokeWidth="1.4"
          strokeOpacity={opacity}
          strokeLinecap="round"
        />
        <Path
          d="M 48 76 C 34 62, 34 42, 54 34 C 60 50, 58 64, 48 76 Z"
          stroke={stroke}
          strokeWidth="1.2"
          strokeOpacity={opacity}
          fill="none"
        />
        <Path
          d="M 64 56 C 78 52, 92 60, 96 76 C 80 78, 68 70, 64 56 Z"
          stroke={stroke}
          strokeWidth="1.2"
          strokeOpacity={opacity}
          fill="none"
        />
        <Path
          d="M 76 38 C 70 24, 78 12, 96 14 C 98 28, 90 38, 76 38 Z"
          stroke={stroke}
          strokeWidth="1.2"
          strokeOpacity={opacity}
          fill="none"
        />
        <Path
          d="M 38 92 C 52 90, 66 96, 70 108 C 54 110, 42 104, 38 92 Z"
          stroke={stroke}
          strokeWidth="1.2"
          strokeOpacity={opacity}
          fill="none"
        />
      </Svg>
    </View>
  );
}
