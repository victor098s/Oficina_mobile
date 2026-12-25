import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Pressable,
  Platform,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { Card } from './ui';
import { radius, spacing, typography, getShadow } from '../theme';

const RANGES = [
  { value: '30d', label: '30d' },
  { value: '3m', label: '3M' },
  { value: '6m', label: '6M' },
  { value: '1a', label: '1A' },
];

const CHART_HEIGHT = 180;
const Y_AXIS_WIDTH = 44;
const GRID_FRACTIONS = [1, 0.75, 0.5, 0.25, 0];

function formatBRLCompact(value) {
  if (!value) return '0';
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(value % 1_000_000 === 0 ? 0 : 1).replace('.', ',')} mi`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(value % 1_000 === 0 ? 0 : 1).replace('.', ',')} mil`;
  }
  return String(Math.round(value));
}

function formatBRLShort(value) {
  return Number(value || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  });
}

function formatDayTooltip(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}` : iso;
}

export function buildRevenuePoints(rows = [], range = '1a', now = new Date()) {
  const days = range === '30d' ? 30 : range === '3m' ? 90 : range === '6m' ? 180 : 365;
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = new Date(end);
  start.setDate(start.getDate() - days + 1);

  const values = new Map(
    (rows || []).map((row) => [String(row.data).slice(0, 10), Number(row.total) || 0])
  );

  if (range === '30d') {
    return Array.from({ length: days }, (_, i) => {
      const date = new Date(start);
      date.setDate(start.getDate() + i);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
        date.getDate()
      ).padStart(2, '0')}`;
      return {
        key,
        label: date.getDate() === 1 || i % 5 === 0 ? String(date.getDate()).padStart(2, '0') : '',
        tooltipLabel: formatDayTooltip(key),
        total: values.get(key) || 0,
      };
    });
  }

  const months = range === '3m' ? 3 : range === '6m' ? 6 : 12;
  const points = [];
  for (let offset = months - 1; offset >= 0; offset--) {
    const month = new Date(end.getFullYear(), end.getMonth() - offset, 1);
    const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;
    let total = 0;
    for (const [day, amount] of values) {
      if (day.startsWith(key)) total += amount;
    }
    const shortLabel = month.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
    points.push({
      key,
      label: shortLabel,
      tooltipLabel: `${shortLabel}/${String(month.getFullYear()).slice(-2)}`,
      total,
    });
  }
  return points;
}

export function RevenueChart({ rows = [], range, setRange }) {
  const { theme } = useApp();
  const isLight = theme.mode === 'light';
  const [activeIndex, setActiveIndex] = useState(null);
  const [plotWidth, setPlotWidth] = useState(0);

  const points = useMemo(() => buildRevenuePoints(rows, range, new Date()), [rows, range]);

  const maxValue = useMemo(
    () => Math.max(1, ...points.map((p) => p.total)),
    [points]
  );

  const axisMax = useMemo(() => {
    const scale = Math.pow(10, Math.floor(Math.log10(maxValue)));
    return Math.ceil(maxValue / scale) * scale || 1;
  }, [maxValue]);

  const hasData = useMemo(() => points.some((p) => p.total > 0), [points]);

  // Reset active bar when switching ranges
  function handleRangeChange(next) {
    setActiveIndex(null);
    setRange(next);
  }

  // Palette faithfully matching Electron dashboard in dark mode, harmonized in light mode
  const palette = {
    cardBg: isLight ? theme.surface : '#171B2B',
    cardBorder: isLight ? theme.line : '#202438',
    pillWrapBg: isLight ? '#F1EEFA' : 'rgba(255,255,255,0.055)',
    tabBg: isLight ? '#E7E0FC' : '#342958',
    tabText: isLight ? '#5C38D6' : '#FFFFFF',
    rangeText: isLight ? '#6B7280' : '#969AAB',
    rangeActiveBg: '#7951F5',
    bar: '#7951F5',
    barActive: '#8B5CFF',
    tooltipBg: '#895CFF',
    tooltipDate: '#E6DDFF',
    gridLine: isLight ? 'rgba(100,116,139,0.18)' : 'rgba(133,143,174,0.18)',
    axisText: isLight ? theme.muted : '#858BA0',
    xLabelText: isLight ? theme.muted : '#9BA0B2',
  };

  const activePoint = activeIndex !== null ? points[activeIndex] : null;
  const barSlot = points.length > 0 && plotWidth > 0 ? plotWidth / points.length : 0;
  const tooltipWidth = 112;
  const tooltipLeft = activePoint && barSlot > 0
    ? Math.max(0, Math.min(plotWidth - tooltipWidth, activeIndex * barSlot + barSlot / 2 - tooltipWidth / 2))
    : 0;
  const activeBarHeight = activePoint
    ? Math.max(activePoint.total > 0 ? 4 : 0, (CHART_HEIGHT * activePoint.total) / axisMax)
    : 0;
  const tooltipBottom = Math.min(CHART_HEIGHT - 38, Math.max(8, activeBarHeight + 8));

  const webBarHover = (idx) =>
    Platform.OS === 'web'
      ? {
          onHoverIn: () => setActiveIndex(idx),
          onHoverOut: () => setActiveIndex((prev) => (prev === idx ? null : prev)),
        }
      : {};

  return (
    <Card
      style={[
        styles.revenueCard,
        {
          backgroundColor: palette.cardBg,
          borderColor: palette.cardBorder,
          ...getShadow(theme, 'card'),
        },
      ]}
    >
      <View style={styles.revenueHead}>
        <View style={[styles.tabWrap, { backgroundColor: palette.pillWrapBg }]}>
          <View style={[styles.tabPill, { backgroundColor: palette.tabBg }]}>
            <Text style={[styles.tabPillText, { color: palette.tabText }]}>FATURAMENTO</Text>
          </View>
        </View>

        <View style={[styles.rangeWrap, { backgroundColor: palette.pillWrapBg }]}>
          {RANGES.map((item) => {
            const active = range === item.value;
            return (
              <TouchableOpacity
                key={item.value}
                onPress={() => handleRangeChange(item.value)}
                activeOpacity={0.8}
                style={[
                  styles.rangeBtn,
                  active && { backgroundColor: palette.rangeActiveBg },
                ]}
              >
                <Text
                  style={[
                    styles.rangeBtnText,
                    { color: active ? '#FFFFFF' : palette.rangeText },
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.chartBody}>
        <View style={styles.yAxis}>
          {GRID_FRACTIONS.map((fraction) => (
            <Text
              key={fraction}
              style={[styles.yLabel, { color: palette.axisText }]}
              numberOfLines={1}
            >
              {formatBRLCompact(axisMax * fraction)}
            </Text>
          ))}
        </View>

        <View style={styles.plotColumn}>
          <View
            style={styles.plotArea}
            onLayout={(e) => setPlotWidth(e.nativeEvent.layout.width)}
          >
            {/* Dashed horizontal gridlines */}
            <View pointerEvents="none" style={styles.gridOverlay}>
              {GRID_FRACTIONS.map((fraction) => (
                <View
                  key={fraction}
                  style={[
                    styles.gridLine,
                    { borderBottomColor: palette.gridLine },
                  ]}
                />
              ))}
            </View>

            {/* Bars */}
            <View style={styles.barsRow}>
              {points.map((point, index) => {
                const isSelected = index === activeIndex;
                const heightPx = point.total > 0
                  ? Math.max(4, (CHART_HEIGHT * point.total) / axisMax)
                  : 0;
                const barMaxW = range === '30d' ? 6 : range === '1a' ? 16 : 24;
                return (
                  <Pressable
                    key={point.key}
                    style={styles.barSlot}
                    onPress={() =>
                      setActiveIndex((prev) => (prev === index ? null : index))
                    }
                    {...webBarHover(index)}
                  >
                    <View
                      style={[
                        styles.barFill,
                        {
                          height: heightPx,
                          maxWidth: barMaxW,
                          backgroundColor: isSelected ? palette.barActive : palette.bar,
                          opacity: isSelected ? 1 : 0.86,
                        },
                      ]}
                    />
                  </Pressable>
                );
              })}
            </View>

            {/* Empty message */}
            {!hasData ? (
              <View pointerEvents="none" style={styles.emptyOverlay}>
                <Text style={[styles.emptyText, { color: palette.axisText }]}>
                  Ainda não há notas emitidas neste período.
                </Text>
              </View>
            ) : null}

            {/* Floating Tooltip */}
            {activePoint ? (
              <View
                pointerEvents="none"
                style={[
                  styles.tooltip,
                  {
                    width: tooltipWidth,
                    left: tooltipLeft,
                    bottom: tooltipBottom,
                    backgroundColor: palette.tooltipBg,
                    ...getShadow(theme, 'button'),
                  },
                ]}
              >
                <Text style={styles.tooltipValue} numberOfLines={1}>
                  {formatBRLShort(activePoint.total)}
                </Text>
                <Text style={[styles.tooltipDate, { color: palette.tooltipDate }]} numberOfLines={1}>
                  {activePoint.tooltipLabel}
                </Text>
              </View>
            ) : null}
          </View>

          {/* X-axis labels */}
          <View style={styles.xAxisRow}>
            {points.map((point) => (
              <View key={`lbl-${point.key}`} style={styles.xLabelSlot}>
                {point.label ? (
                  <Text
                    style={[
                      styles.xLabel,
                      { color: palette.xLabelText },
                    ]}
                    numberOfLines={1}
                  >
                    {point.label}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
        </View>
      </View>
    </Card>
  );
}

function shiftMonth(monthStr, delta) {
  const [y, m] = String(monthStr).split('-').map(Number);
  const d = new Date(y, (m || 1) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthLabel(monthStr) {
  const [y, m] = String(monthStr).split('-').map(Number);
  const d = new Date(y, (m || 1) - 1, 1);
  const text = d.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }).replace('.', '');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function ServicesChartCard({ services, month, onChangeMonth }) {
  const { theme } = useApp();
  const currentTotal = Number(services?.current_total || 0);
  const previousTotal = Number(services?.previous_total || 0);
  const weeks = services?.weeks || [
    { week: 1, total: 0 },
    { week: 2, total: 0 },
    { week: 3, total: 0 },
    { week: 4, total: 0 },
  ];

  const completedChange = previousTotal
    ? Math.round(((currentTotal - previousTotal) / previousTotal) * 100)
    : currentTotal
      ? 100
      : 0;
  const maxWeek = Math.max(1, ...weeks.map((w) => Number(w.total) || 0));
  const isPositive = completedChange >= 0;

  return (
    <Card>
      <View style={styles.svcHead}>
        <Text style={[typography.sectionTitle, { color: theme.text }]}>
          Serviços realizados
        </Text>
        <View
          style={[
            styles.monthPicker,
            { backgroundColor: theme.surface2, borderColor: theme.line },
          ]}
        >
          <TouchableOpacity
            onPress={() => onChangeMonth(shiftMonth(month, -1))}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.monthArrow}
          >
            <Ionicons name="chevron-back" size={16} color={theme.text} />
          </TouchableOpacity>
          <Text style={[typography.caption, styles.monthLabel, { color: theme.text }]}>
            {formatMonthLabel(month)}
          </Text>
          <TouchableOpacity
            onPress={() => onChangeMonth(shiftMonth(month, 1))}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.monthArrow}
          >
            <Ionicons name="chevron-forward" size={16} color={theme.text} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.svcSummary}>
        <Text style={[typography.statValue, { color: theme.text }]}>{currentTotal}</Text>
        <Text style={[typography.sectionSubtitle, { color: theme.muted }]}>
          Notas emitidas neste mês
        </Text>
        <Text
          style={[
            typography.caption,
            { color: isPositive ? theme.success : theme.danger },
          ]}
        >
          {previousTotal
            ? `${completedChange > 0 ? '+' : ''}${completedChange}%`
            : currentTotal
              ? 'Novo'
              : '0%'}{' '}
          em relação ao mês anterior
        </Text>
      </View>

      <View style={[styles.svcWeekly, { borderTopColor: theme.line }]}>
        <Text style={[typography.label, styles.svcWeeklyTitle, { color: theme.text }]}>
          Quantidade por semana
        </Text>
        <View style={styles.svcBarsRow}>
          {weeks.map((week) => {
            const val = Number(week.total) || 0;
            const pct = val > 0 ? Math.max(8, Math.round((val / maxWeek) * 100)) : 4;
            return (
              <View key={week.week} style={styles.svcWeekCol}>
                <Text style={[typography.caption, { color: theme.text }]}>{val}</Text>
                <View style={styles.svcBarTrack}>
                  <View
                    style={[
                      styles.svcBarFill,
                      {
                        height: `${pct}%`,
                        backgroundColor: val > 0 ? '#347FD1' : theme.surface2,
                      },
                    ]}
                  />
                </View>
                <Text style={[typography.micro, { color: theme.muted }]}>
                  {week.week}ª sem.
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      <View style={[styles.svcFooter, { borderTopColor: theme.line }]}>
        <Text style={[typography.rowSubtitle, { color: theme.muted }]}>Mês anterior</Text>
        <Text style={[typography.rowTitle, { color: theme.text }]}>
          {previousTotal} {previousTotal === 1 ? 'nota' : 'notas'}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  revenueCard: {
    padding: spacing.lg,
    paddingBottom: spacing.md,
    borderRadius: radius.lg,
  },
  revenueHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  tabWrap: {
    borderRadius: radius.xs,
    padding: 4,
  },
  tabPill: {
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  tabPillText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  rangeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.xs,
    padding: 4,
    gap: 2,
  },
  rangeBtn: {
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    minWidth: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rangeBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  chartBody: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingTop: spacing.xs,
  },
  yAxis: {
    width: Y_AXIS_WIDTH,
    height: CHART_HEIGHT,
    justifyContent: 'space-between',
    paddingRight: spacing.xs,
  },
  yLabel: {
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'right',
    lineHeight: 12,
  },
  plotColumn: {
    flex: 1,
    minWidth: 0,
  },
  plotArea: {
    height: CHART_HEIGHT,
    position: 'relative',
  },
  gridOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
  },
  gridLine: {
    borderBottomWidth: 1,
    borderStyle: 'dashed',
  },
  barsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  barSlot: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 1,
  },
  barFill: {
    width: '68%',
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  emptyOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  emptyText: {
    fontSize: 12,
    textAlign: 'center',
  },
  tooltip: {
    position: 'absolute',
    borderRadius: radius.xs,
    paddingVertical: 5,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  tooltipValue: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  tooltipDate: {
    fontSize: 10,
    fontWeight: '500',
    marginTop: 1,
  },
  xAxisRow: {
    flexDirection: 'row',
    marginTop: spacing.xs + 2,
    minHeight: 16,
  },
  xLabelSlot: {
    flex: 1,
    alignItems: 'center',
    overflow: 'visible',
  },
  xLabel: {
    fontSize: 9,
    fontWeight: '600',
    textTransform: 'lowercase',
  },

  svcHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  monthPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.xs,
    paddingVertical: 4,
    paddingHorizontal: 6,
    gap: 6,
  },
  monthArrow: {
    padding: 2,
  },
  monthLabel: {
    minWidth: 68,
    textAlign: 'center',
  },
  svcSummary: {
    gap: 3,
  },
  svcWeekly: {
    borderTopWidth: 1,
    marginTop: spacing.lg,
    paddingTop: spacing.md,
  },
  svcWeeklyTitle: {
    marginBottom: spacing.md,
  },
  svcBarsRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: spacing.sm,
    height: 112,
  },
  svcWeekCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  svcBarTrack: {
    flex: 1,
    width: '100%',
    justifyContent: 'flex-end',
    borderRadius: 4,
    overflow: 'hidden',
  },
  svcBarFill: {
    width: '100%',
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  svcFooter: {
    borderTopWidth: 1,
    marginTop: spacing.md,
    paddingTop: spacing.sm + 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
