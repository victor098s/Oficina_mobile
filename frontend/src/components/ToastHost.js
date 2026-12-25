import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { radius, spacing, sizes, getShadow } from '../theme';

export default function ToastHost() {
  const { notice, theme } = useApp();
  const insets = useSafeAreaInsets();
  if (!notice) return null;

  const isError = notice.type === 'error';
  const bottomOffset = sizes.tabBarBaseHeight + Math.max(insets.bottom, 10) + spacing.sm;

  return (
    <View
      pointerEvents="none"
      style={[
        styles.toast,
        {
          bottom: bottomOffset,
          backgroundColor: isError ? theme.redSoft : theme.greenSoft,
          borderColor: isError ? theme.toastErrorBorder : theme.toastSuccessBorder,
          ...getShadow(theme, 'toast'),
        },
      ]}
    >
      <Ionicons
        name={isError ? 'alert-circle' : 'checkmark-circle'}
        size={18}
        color={isError ? theme.danger : theme.success}
      />
      <Text style={[styles.text, { color: isError ? theme.danger : theme.success }]}>
        {notice.msg}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    borderRadius: radius.sm,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    borderWidth: 1,
    zIndex: 99,
  },
  text: {
    fontSize: 13,
    flex: 1,
    fontWeight: '600',
    lineHeight: 18,
  },
});
