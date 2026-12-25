import React, { useMemo, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { radius, spacing, sizes, typography } from '../theme';
import { useApp } from '../context/AppContext';

function parseISODate(value) {
  const m = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return new Date();
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? new Date() : d;
}
function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
function toBR(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}
function normalizeTypedDate(text) {
  const br = String(text).trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (br) return `${br[3]}-${br[2]}-${br[1]}`;
  const iso = String(text).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  return text;
}

export default function DateInput({ label, value, onChange, placeholder = 'Selecionar data', style }) {
  const { theme } = useApp();
  const [open, setOpen] = useState(false);
  const webDateRef = useRef(null);
  const dateValue = useMemo(() => parseISODate(value), [value]);

  function onPick(event, selected) {
    if (Platform.OS === 'android') setOpen(false);
    if (event?.type === 'dismissed') return;
    const next = selected || dateValue;
    onChange(toISODate(next));
  }

  function openWebPicker() {
    const el = webDateRef.current;
    if (!el) return;
    try {
      if (typeof el.showPicker === 'function') el.showPicker();
      else el.click();
    } catch {
      try { el.click(); } catch {}
    }
  }

  return (
    <View style={[styles.wrap, style]}>
      {label ? <Text style={[typography.label, styles.label, { color: theme.muted }]}>{label}</Text> : null}
      {Platform.OS === 'web' ? (
        <View style={[styles.field, { backgroundColor: theme.inputBg, borderColor: theme.line }]}>
          <TextInput
            value={value ? toBR(value) : ''}
            onChangeText={(t) => onChange(normalizeTypedDate(t))}
            placeholder={placeholder}
            placeholderTextColor={theme.placeholder}
            style={[styles.webInput, { color: theme.text }]}
          />
          <TouchableOpacity
            onPress={openWebPicker}
            activeOpacity={0.8}
            style={[styles.iconWrap, { borderLeftColor: theme.line, backgroundColor: theme.surface2 }]}
            accessibilityRole="button"
            accessibilityLabel="Abrir calendário"
          >
            <Ionicons name="calendar-outline" size={18} color={theme.blue} />
          </TouchableOpacity>
          {React.createElement('input', {
            ref: webDateRef,
            type: 'date',
            value: value || '',
            onChange: (e) => onChange(e?.target?.value || ''),
            style: {
              position: 'absolute',
              opacity: 0,
              width: 1,
              height: 1,
              right: 0,
              bottom: 0,
              pointerEvents: 'none',
            },
            tabIndex: -1,
            'aria-hidden': true,
          })}
        </View>
      ) : (
        <>
          <TouchableOpacity
            style={[styles.field, { backgroundColor: theme.inputBg, borderColor: theme.line }]}
            onPress={() => setOpen(true)}
            activeOpacity={0.85}
          >
            <Text style={[styles.value, { color: value ? theme.text : theme.placeholder }]}>
              {value ? toBR(value) : placeholder}
            </Text>
            <View style={[styles.iconWrap, { borderLeftColor: theme.line, backgroundColor: theme.surface2 }]}>
              <Ionicons name="calendar-outline" size={18} color={theme.blue} />
            </View>
          </TouchableOpacity>
          {open ? (
            <DateTimePicker
              value={dateValue}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={onPick}
            />
          ) : null}
          {open && Platform.OS === 'ios' ? (
            <TouchableOpacity style={styles.iosDone} onPress={() => setOpen(false)}>
              <Text style={[typography.buttonMd, { color: theme.blue }]}>Concluir</Text>
            </TouchableOpacity>
          ) : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: spacing.md,
  },
  label: {
    marginBottom: spacing.xs,
  },
  field: {
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingLeft: spacing.md,
    paddingRight: 0,
    height: sizes.inputHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  value: {
    fontSize: 14,
    flex: 1,
  },
  webInput: {
    fontSize: 14,
    flex: 1,
    height: '100%',
    paddingVertical: 0,
  },
  iconWrap: {
    width: sizes.inputHeight,
    height: sizes.inputHeight,
    alignItems: 'center',
    justifyContent: 'center',
    borderLeftWidth: 1,
  },
  iosDone: {
    alignSelf: 'flex-end',
    marginTop: spacing.xs,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
});
