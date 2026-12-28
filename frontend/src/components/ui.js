import React from 'react';
import {
  View,
  Text,
  Image,
  Modal,
  Pressable,
  ActivityIndicator,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { radius, spacing, sizes, typography, getShadow } from '../theme';
import { formatDateBR, getInitials } from '../utils/format';
import { useApp } from '../context/AppContext';

export function Screen({ children, scroll = true, refreshControl, style, contentContainerStyle }) {
  const { theme } = useApp();
  if (scroll) {
    return (
      <ScrollView
        style={[styles.screen, { backgroundColor: theme.bg }, style]}
        contentContainerStyle={[styles.screenContent, contentContainerStyle]}
        refreshControl={refreshControl}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    );
  }
  return (
    <View style={[styles.screen, styles.screenContent, { backgroundColor: theme.bg }, style]}>
      {children}
    </View>
  );
}

export function PageHeader({ title, subtitle, actionLabel, actionIcon = 'add', onAction, search, children }) {
  const { theme } = useApp();
  return (
    <View style={styles.pageHeader}>
      <View style={styles.pageHeaderTop}>
        <View style={styles.pageHeaderTextWrap}>
          {title ? <Text style={[typography.pageTitle, { color: theme.text }]}>{title}</Text> : null}
          {subtitle ? (
            <Text style={[typography.pageSubtitle, styles.pageHeaderSubtitle, { color: theme.muted }]}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {actionLabel && onAction ? (
          <PrimaryButton
            title={actionLabel}
            icon={actionIcon}
            size="sm"
            onPress={onAction}
            style={styles.pageHeaderButton}
          />
        ) : null}
      </View>
      {search ? <View style={styles.pageHeaderSearch}>{search}</View> : null}
      {children ? <View style={styles.pageHeaderExtra}>{children}</View> : null}
    </View>
  );
}

export function Card({ children, style }) {
  const { theme } = useApp();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.line,
          ...getShadow(theme, 'card'),
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function SectionTitle({ title, subtitle, right, style }) {
  const { theme } = useApp();
  return (
    <View style={[styles.sectionTitleRow, style]}>
      <View style={styles.sectionTitleTextWrap}>
        <Text style={[typography.sectionTitle, { color: theme.text }]}>{title}</Text>
        {subtitle ? (
          <Text style={[typography.sectionSubtitle, styles.sectionSubtitle, { color: theme.muted }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <View style={styles.sectionTitleRight}>{right}</View> : null}
    </View>
  );
}

export function ButtonRow({ children, style }) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={[styles.buttonRow, style]}>
      {items.map((child, idx) => (
        <View key={child.key || idx} style={styles.buttonRowItem}>
          {child}
        </View>
      ))}
    </View>
  );
}

export function StatGrid({ children, style }) {
  const items = React.Children.toArray(children).filter(Boolean);
  const rows = [];
  for (let i = 0; i < items.length; i += 2) {
    rows.push(items.slice(i, i + 2));
  }
  return (
    <View style={[styles.statGrid, style]}>
      {rows.map((pair, rowIndex) => (
        <View key={rowIndex} style={styles.statGridRow}>
          {pair.map((item, colIndex) => (
            <View key={item.key || colIndex} style={styles.statGridCol}>
              {item}
            </View>
          ))}
          {pair.length === 1 ? <View style={styles.statGridCol} /> : null}
        </View>
      ))}
    </View>
  );
}

export function StatCard({ label, value, icon, sub, style }) {
  const { theme } = useApp();
  return (
    <Card style={[styles.statCard, style]}>
      <View style={styles.statCardTop}>
        <View style={[styles.statIconBox, { backgroundColor: theme.blueSoft }]}>
          {icon ? <Ionicons name={icon} size={16} color={theme.blue} /> : null}
        </View>
        <Text
          style={[typography.caption, styles.statLabel, { color: theme.muted }]}
          numberOfLines={2}
        >
          {label}
        </Text>
      </View>
      <Text style={[typography.statValue, styles.statValue, { color: theme.text }]}>
        {value ?? 0}
      </Text>
      {sub ? (
        <Text style={[typography.caption, styles.statSub, { color: theme.muted }]} numberOfLines={1}>
          {sub}
        </Text>
      ) : null}
    </Card>
  );
}

export function PrimaryButton({
  title,
  onPress,
  icon,
  style,
  textStyle,
  disabled,
  loading,
  variant = 'primary',
  size = 'md',
}) {
  const { theme } = useApp();
  const palette = {
    primary: { bg: theme.blue, fg: theme.primaryText, border: 'transparent', borderWidth: 0, shadow: 'button' },
    secondary: { bg: theme.surface2, fg: theme.secondaryText, border: theme.line, borderWidth: 1, shadow: 'none' },
    danger: { bg: theme.red, fg: theme.primaryText, border: 'transparent', borderWidth: 0, shadow: 'button' },
    blueSoft: { bg: theme.blueSoft, fg: theme.blue, border: theme.blueBorder, borderWidth: 1, shadow: 'none' },
    successSoft: { bg: theme.greenSoft, fg: theme.success, border: theme.greenBorder, borderWidth: 1, shadow: 'none' },
    dangerSoft: { bg: theme.redSoft, fg: theme.danger, border: theme.redBorder, borderWidth: 1, shadow: 'none' },
  };
  const v = palette[variant] || palette.primary;

  const sizeConfig = {
    sm: { height: sizes.buttonSm, paddingHorizontal: spacing.md, iconSize: 15, text: typography.buttonSm },
    md: { height: sizes.buttonMd, paddingHorizontal: spacing.md, iconSize: 16, text: typography.buttonMd },
    lg: { height: sizes.buttonLg, paddingHorizontal: spacing.lg, iconSize: 18, text: typography.buttonLg },
  };
  const s = sizeConfig[size] || sizeConfig.md;
  const isDisabled = disabled || loading;

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.82}
      style={[
        styles.buttonBase,
        {
          height: s.height,
          paddingHorizontal: s.paddingHorizontal,
          backgroundColor: v.bg,
          borderColor: v.border,
          borderWidth: v.borderWidth,
          opacity: isDisabled ? 0.55 : 1,
          ...getShadow(theme, v.shadow),
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={v.fg} style={styles.buttonIcon} />
      ) : icon ? (
        <Ionicons name={icon} size={s.iconSize} color={v.fg} style={styles.buttonIcon} />
      ) : null}
      <Text
        numberOfLines={1}
        style={[s.text, { color: v.fg }, textStyle]}
      >
        {title}
      </Text>
    </TouchableOpacity>
  );
}

export function ActionButton({ title, onPress, icon, tone = 'blue', disabled, style }) {
  const { theme } = useApp();
  const map = {
    blue: { bg: theme.blueSoft, fg: theme.blue, border: theme.blueBorder },
    green: { bg: theme.greenSoft, fg: theme.success, border: theme.greenBorder },
    red: { bg: theme.redSoft, fg: theme.danger, border: theme.redBorder },
    neutral: { bg: theme.surface2, fg: theme.secondaryText, border: theme.line },
  };
  const t = map[tone] || map.neutral;

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
      hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
      style={[
        styles.actionBtn,
        {
          backgroundColor: t.bg,
          borderColor: t.border,
          opacity: disabled ? 0.55 : 1,
        },
        style,
      ]}
    >
      {icon ? <Ionicons name={icon} size={13} color={t.fg} style={title ? styles.actionBtnIcon : null} /> : null}
      {title ? (
        <Text numberOfLines={1} style={[typography.buttonSm, { color: t.fg }]}>
          {title}
        </Text>
      ) : null}
    </TouchableOpacity>
  );
}

// Unified wrapper keeping backward compatibility for any SmallButton imports.
export function SmallButton({ title, onPress, icon, color, tone = 'blue', style }) {
  const inferredTone = color ? undefined : tone;
  return (
    <ActionButton
      title={title}
      onPress={onPress}
      icon={icon}
      tone={inferredTone || 'blue'}
      style={style}
    />
  );
}

export function FieldLabel({ children, style }) {
  const { theme } = useApp();
  return <Text style={[typography.label, styles.fieldLabel, { color: theme.muted }, style]}>{children}</Text>;
}

export function Input({
  label,
  value,
  onChangeText,
  placeholder,
  multiline,
  keyboardType,
  style,
  inputStyle,
  autoCapitalize,
  secureTextEntry,
  editable = true,
}) {
  const { theme } = useApp();
  return (
    <View style={[styles.inputWrap, style]}>
      {label ? <FieldLabel>{label}</FieldLabel> : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.placeholder}
        multiline={multiline}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize || 'sentences'}
        secureTextEntry={secureTextEntry}
        editable={editable}
        style={[
          styles.inputField,
          {
            backgroundColor: theme.inputBg,
            borderColor: theme.line,
            color: theme.text,
            minHeight: multiline ? sizes.inputMultilineMin : sizes.inputHeight,
            textAlignVertical: multiline ? 'top' : 'center',
            paddingTop: multiline ? spacing.sm + 2 : 0,
            paddingBottom: multiline ? spacing.sm + 2 : 0,
          },
          inputStyle,
        ]}
      />
    </View>
  );
}

export function SearchField({ value, onChangeText, placeholder, style }) {
  const { theme } = useApp();
  return (
    <View
      style={[
        styles.searchField,
        {
          backgroundColor: theme.inputBg,
          borderColor: theme.line,
        },
        style,
      ]}
    >
      <Ionicons name="search-outline" size={18} color={theme.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.placeholder}
        style={[styles.searchInput, { color: theme.text }]}
      />
      {value ? (
        <TouchableOpacity
          onPress={() => onChangeText('')}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="Limpar busca"
        >
          <Ionicons name="close-circle" size={18} color={theme.muted} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function SegmentedFilter({ options, value, onChange, style }) {
  const { theme } = useApp();
  return (
    <View style={[styles.segmentedRow, style]}>
      {options.map((option) => {
        const active = value === option;
        return (
          <TouchableOpacity
            key={option}
            onPress={() => onChange(option)}
            activeOpacity={0.82}
            style={[
              styles.segmentedItem,
              {
                backgroundColor: active ? theme.blue : theme.surface,
                borderColor: active ? theme.blue : theme.line,
              },
            ]}
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              style={[
                typography.caption,
                { color: active ? theme.primaryText : theme.muted },
              ]}
            >
              {option}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export function Tag({ text, tone = 'blue', style }) {
  const { theme } = useApp();
  const map = {
    blue: { bg: theme.tagBlueBg, fg: theme.tagBlueFg, border: theme.blueBorder },
    green: { bg: theme.tagGreenBg, fg: theme.tagGreenFg, border: theme.greenBorder },
    amber: { bg: theme.tagAmberBg, fg: theme.tagAmberFg, border: theme.amberBorder },
    red: { bg: theme.tagRedBg, fg: theme.tagRedFg, border: theme.redBorder },
    gray: { bg: theme.tagGrayBg, fg: theme.tagGrayFg, border: theme.line },
  };
  const t = map[tone] || map.gray;
  return (
    <View style={[styles.tag, { backgroundColor: t.bg, borderColor: t.border }, style]}>
      <Text numberOfLines={1} style={[typography.tag, { color: t.fg }]}>
        {text}
      </Text>
    </View>
  );
}

export function statusTone(status) {
  const s = String(status || '').toLowerCase();
  if (['concluído', 'concluido', 'confirmado', 'pago', 'entregue', 'emitida', 'ativo'].includes(s)) return 'green';
  if (['cancelado', 'cancelada', 'atrasado', 'inativo'].includes(s)) return 'red';
  if (['arquivada', 'arquivado', 'rascunho'].includes(s)) return 'gray';
  if (['em andamento', 'em execução', 'a pagar', 'pendente', 'agendado', 'a fazer'].includes(s)) return 'amber';
  return 'blue';
}

export function HelperBox({ tone = 'info', icon, text, children, style }) {
  const { theme } = useApp();
  const map = {
    info: { bg: theme.blueSoft, border: theme.blueBorder, fg: theme.blue },
    warning: { bg: theme.amberSoft, border: theme.amberBorder, fg: theme.warning },
    error: { bg: theme.redSoft, border: theme.redBorder, fg: theme.danger },
    success: { bg: theme.greenSoft, border: theme.greenBorder, fg: theme.success },
    neutral: { bg: theme.surface2, border: theme.line, fg: theme.text },
  };
  const t = map[tone] || map.neutral;
  return (
    <View style={[styles.helperBox, { backgroundColor: t.bg, borderColor: t.border }, style]}>
      {icon ? <Ionicons name={icon} size={16} color={t.fg} style={styles.helperBoxIcon} /> : null}
      <View style={styles.helperBoxContent}>
        {text ? <Text style={[styles.helperBoxText, { color: t.fg }]}>{text}</Text> : null}
        {children}
      </View>
    </View>
  );
}

export function EmptyState({ icon = 'file-tray-outline', text }) {
  const { theme } = useApp();
  return (
    <View style={styles.emptyState}>
      <View style={[styles.emptyIconBox, { backgroundColor: theme.surface2, borderColor: theme.line }]}>
        <Ionicons name={icon} size={24} color={theme.muted} />
      </View>
      <Text style={[styles.emptyText, { color: theme.muted }]}>{text}</Text>
    </View>
  );
}

export function LoadingBlock({ text = 'Carregando...', style }) {
  const { theme } = useApp();
  return (
    <View style={[styles.loadingBlock, style]}>
      <ActivityIndicator color={theme.tabActive} />
      <Text style={[styles.loadingText, { color: theme.muted }]}>{text}</Text>
    </View>
  );
}

export function ErrorBlock({ message, onRetry }) {
  const { theme } = useApp();
  return (
    <Card
      style={[
        styles.errorCard,
        {
          backgroundColor: theme.errorCardBg,
          borderColor: theme.errorCardBorder,
        },
      ]}
    >
      <View style={[styles.errorIconBox, { backgroundColor: theme.redSoft }]}>
        <Ionicons name="alert-circle" size={20} color={theme.danger} />
      </View>
      <Text style={[typography.rowTitle, styles.errorTitle, { color: theme.text }]}>
        Não foi possível carregar
      </Text>
      <Text style={[typography.rowSubtitle, styles.errorMessage, { color: theme.muted }]}>
        {message}
      </Text>
      {onRetry ? (
        <PrimaryButton
          title="Tentar novamente"
          icon="refresh-outline"
          onPress={onRetry}
          style={styles.errorRetryBtn}
        />
      ) : null}
    </Card>
  );
}

export function Avatar({ name, size = 44 }) {
  const { theme } = useApp();
  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: theme.avatarBg,
          borderColor: theme.avatarBorder,
        },
      ]}
    >
      <Text
        style={[
          styles.avatarText,
          {
            color: theme.avatarText,
            fontSize: Math.max(12, Math.round(size * 0.34)),
          },
        ]}
      >
        {getInitials(name)}
      </Text>
    </View>
  );
}

export function VehicleThumb({ uri, size = 'md', style }) {
  const { theme } = useApp();
  const dims = size === 'sm'
    ? { width: 48, height: 36, icon: 18 }
    : { width: sizes.thumbWidth, height: sizes.thumbHeight, icon: 20 };

  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={[
          styles.vehicleThumb,
          {
            width: dims.width,
            height: dims.height,
            backgroundColor: theme.surface2,
          },
          style,
        ]}
        resizeMode="cover"
      />
    );
  }
  return (
    <View
      style={[
        styles.vehicleThumb,
        styles.vehicleThumbPlaceholder,
        {
          width: dims.width,
          height: dims.height,
          backgroundColor: theme.surface2,
          borderColor: theme.line,
        },
        style,
      ]}
    >
      <Ionicons name="car-sport-outline" size={dims.icon} color={theme.muted} />
    </View>
  );
}

export function ListRow({ title, subtitle, right, onPress, leading, last = false, style }) {
  const { theme } = useApp();
  const Wrap = onPress ? TouchableOpacity : View;
  return (
    <Wrap
      onPress={onPress}
      activeOpacity={0.75}
      style={[
        styles.listRow,
        !last && { borderBottomWidth: 1, borderBottomColor: theme.line },
        last && styles.listRowLast,
        style,
      ]}
    >
      {leading ? <View style={styles.listRowLeading}>{leading}</View> : null}
      <View style={styles.listRowBody}>
        <Text style={[typography.rowTitle, { color: theme.text }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[typography.rowSubtitle, styles.listRowSubtitle, { color: theme.muted }]} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <View style={styles.listRowRight}>{right}</View> : null}
    </Wrap>
  );
}

export function InfoLine({ label, value, last = false }) {
  const { theme } = useApp();
  return (
    <View
      style={[
        styles.infoLine,
        !last && { borderBottomWidth: 1, borderBottomColor: theme.line },
        last && styles.infoLineLast,
      ]}
    >
      <Text style={[typography.caption, styles.infoLabel, { color: theme.infoLabel }]}>{label}</Text>
      <Text style={[typography.body, { color: theme.text }]}>{value || '-'}</Text>
    </View>
  );
}

export function Chip({ label, selected, onPress, style }) {
  const { theme } = useApp();
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? theme.chipSelectedBg : theme.chipBg,
          borderColor: selected ? theme.blue : theme.line,
        },
        style,
      ]}
    >
      <Text
        numberOfLines={1}
        style={[
          typography.chip,
          { color: selected ? theme.chipSelectedText : theme.chipText },
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  icon = 'alert-circle-outline',
  tone = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  const { theme } = useApp();
  const isDanger = tone === 'danger';
  const accentBg = isDanger ? theme.redSoft : theme.blueSoft;
  const accentBorder = isDanger ? theme.redBorder : theme.blueBorder;
  const accentFg = isDanger ? theme.danger : theme.blue;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={loading ? undefined : onCancel}
    >
      <Pressable
        style={styles.modalBackdrop}
        onPress={loading ? undefined : onCancel}
      >
        <Pressable
          style={[
            styles.modalCard,
            {
              backgroundColor: theme.surface,
              borderColor: theme.line,
              ...getShadow(theme, 'toast'),
            },
          ]}
          onPress={(e) => e.stopPropagation?.()}
        >
          <View
            style={[
              styles.modalIconBox,
              { backgroundColor: accentBg, borderColor: accentBorder },
            ]}
          >
            <Ionicons name={icon} size={22} color={accentFg} />
          </View>
          <Text style={[typography.sectionTitle, styles.modalTitle, { color: theme.text }]}>
            {title}
          </Text>
          {message ? (
            <Text style={[typography.body, styles.modalMessage, { color: theme.muted }]}>
              {message}
            </Text>
          ) : null}
          <ButtonRow style={styles.modalActions}>
            <PrimaryButton
              title={cancelLabel}
              variant="secondary"
              disabled={loading}
              onPress={onCancel}
            />
            <PrimaryButton
              title={confirmLabel}
              variant={isDanger ? 'danger' : 'primary'}
              loading={loading}
              disabled={loading}
              onPress={onConfirm}
            />
          </ButtonRow>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function formatMetaDate(value) {
  return formatDateBR(value);
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  screenContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl + spacing.md,
  },

  pageHeader: {
    marginBottom: spacing.md,
  },
  pageHeaderTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
  pageHeaderTextWrap: {
    flex: 1,
  },
  pageHeaderSubtitle: {
    marginTop: 2,
  },
  pageHeaderButton: {
    minWidth: sizes.headerBtnMinWidth,
    flexShrink: 0,
  },
  pageHeaderSearch: {
    marginTop: spacing.md,
  },
  pageHeaderExtra: {
    marginTop: spacing.sm,
  },

  card: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },

  sectionTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  sectionTitleTextWrap: {
    flex: 1,
  },
  sectionSubtitle: {
    marginTop: 2,
  },
  sectionTitleRight: {
    flexShrink: 0,
  },

  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  buttonRowItem: {
    flex: 1,
    minWidth: 0,
  },

  buttonBase: {
    borderRadius: radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonIcon: {
    marginRight: spacing.xs,
  },

  actionBtn: {
    height: sizes.actionBtn,
    minWidth: sizes.actionBtnMinWidth,
    paddingHorizontal: spacing.md,
    borderRadius: radius.xs,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnIcon: {
    marginRight: spacing.xxs + 1,
  },

  statGrid: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  statGridRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statGridCol: {
    flex: 1,
    minWidth: 0,
  },
  statCard: {
    marginBottom: 0,
    padding: spacing.md,
    minHeight: 118,
    justifyContent: 'space-between',
  },
  statCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  statIconBox: {
    width: sizes.iconBoxSm,
    height: sizes.iconBoxSm,
    borderRadius: radius.xs + 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  statLabel: {
    flex: 1,
  },
  statValue: {
    marginTop: spacing.sm + 2,
  },
  statSub: {
    marginTop: spacing.xxs,
  },

  fieldLabel: {
    marginBottom: spacing.xs,
  },
  inputWrap: {
    marginBottom: spacing.md,
  },
  inputField: {
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    fontSize: 14,
  },

  searchField: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: sizes.inputHeight,
    gap: spacing.xs + 2,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
    height: '100%',
  },

  segmentedRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  segmentedItem: {
    flex: 1,
    height: sizes.chipHeight,
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },

  tag: {
    height: sizes.tagHeight,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  helperBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: spacing.sm + 2,
    gap: spacing.xs + 2,
  },
  helperBoxIcon: {
    marginTop: 1,
  },
  helperBoxContent: {
    flex: 1,
  },
  helperBoxText: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
  },

  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  emptyIconBox: {
    width: sizes.iconBoxLg,
    height: sizes.iconBoxLg,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  emptyText: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },

  loadingBlock: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: spacing.md,
    fontSize: 13,
  },

  errorCard: {
    alignItems: 'flex-start',
  },
  errorIconBox: {
    width: sizes.iconBoxMd,
    height: sizes.iconBoxMd,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorTitle: {
    marginTop: spacing.sm,
  },
  errorMessage: {
    marginTop: spacing.xxs,
  },
  errorRetryBtn: {
    marginTop: spacing.md,
    alignSelf: 'stretch',
  },

  avatar: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarText: {
    fontWeight: '800',
  },

  vehicleThumb: {
    borderRadius: radius.xs,
  },
  vehicleThumbPlaceholder: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    minHeight: 62,
  },
  listRowLast: {
    paddingBottom: spacing.xxs,
  },
  listRowLeading: {
    marginRight: spacing.sm + 2,
  },
  listRowBody: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  listRowSubtitle: {
    marginTop: 3,
  },
  listRowRight: {
    flexShrink: 0,
    alignItems: 'flex-end',
  },

  infoLine: {
    paddingVertical: spacing.sm + 1,
  },
  infoLineLast: {
    paddingBottom: spacing.xxs,
  },
  infoLabel: {
    marginBottom: spacing.xxs,
  },

  chip: {
    height: sizes.chipHeight,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    marginRight: spacing.xs + 2,
    marginBottom: spacing.xs + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.xl,
  },
  modalIconBox: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: {
    marginBottom: spacing.xs,
  },
  modalMessage: {
    marginBottom: spacing.lg,
  },
  modalActions: {
    marginTop: spacing.xs,
  },
});
