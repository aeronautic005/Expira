import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';

/**
 * Subtle organic wavy divider inspired by the reference UI's cozy top header line.
 */
export function WaveDivider({ style }) {
  const { colors } = useTheme();
  return (
    <View style={[{ width: '100%', height: 14, overflow: 'hidden' }, style]}>
      <Svg width="100%" height="14" viewBox="0 0 360 14" preserveAspectRatio="none">
        <Path
          d="M 0 7 Q 22.5 1, 45 7 T 90 7 T 135 7 T 180 7 T 225 7 T 270 7 T 315 7 T 360 7"
          fill="none"
          stroke={colors.waveStroke}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}
