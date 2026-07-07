import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Dimensions,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { ScrollView as GHScrollView } from 'react-native-gesture-handler';
import { BarChart, LineChart } from 'react-native-gifted-charts';
import { wp, hp } from '../../components/Common/HeightWidthRation';
import moment from 'moment';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';

/* ────────────────── HELPERS ────────────────── */

const safeNumber = v => {
  const n = Number(v);
  return isNaN(n) || n <= 0 ? null : n;
};

const getMonthKey = date => {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

/* Range options */
const RANGES = [
  { label: '3M', value: '3M', months: 3 },
  { label: '7M', value: '7M', months: 7 },
  { label: '12M', value: '12M', months: 12 },
];

/* Metrics shown in summary / monthly table */
const ALL_METRICS = [
  { key: 'height', label: 'Height', unit: 'cm', color: '#16A34A', icon: '📏' },
  { key: 'weight', label: 'Weight', unit: 'kg', color: '#2563EB', icon: '⚖️' },
  { key: 'headCircumference', label: 'Head Circ.', unit: 'cm', color: '#9333EA', icon: '🔵' },
  { key: 'armCircumference', label: 'Arm Circ.', unit: 'cm', color: '#F97316', icon: '💪' },
];

/* ═══════════════════ COMPONENT ═══════════════════ */

export default function GrowthChart({
  records = [],
  activeMetric,
  setActiveMetric,
}) {
  const [range, setRange] = useState('3M');
  const [chartMode, setChartMode] = useState('bar');   // 'bar' | 'line'
  const [dataMode, setDataMode] = useState('avg');   // 'avg' | 'monthly'

  const screenWidth = Dimensions.get('window').width;
  const chartWidth = screenWidth - wp(60);

  /* ── All months spanning the data ── */
  const allMonthsFromData = useMemo(() => {
    if (!records.length) return [];
    const sorted = [...records].sort((a, b) => new Date(a.recordedAt) - new Date(b.recordedAt));
    const first = new Date(sorted[0].recordedAt);
    const last = new Date(sorted.at(-1).recordedAt);
    const months = [];
    const d = new Date(first.getFullYear(), first.getMonth(), 1);
    while (d <= last) {
      months.push({ key: getMonthKey(d), label: moment(d).format('MMM YY') });
      d.setMonth(d.getMonth() + 1);
    }
    return months;
  }, [records]);

  /* ── Apply range filter ── */
  const months = useMemo(() => {
    if (!allMonthsFromData.length) return [];
    const found = RANGES.find(r => r.value === range);
    return found?.months ? allMonthsFromData.slice(-found.months) : allMonthsFromData;
  }, [allMonthsFromData, range]);

  /* ── Month keys in range ── */
  const monthKeysInRange = useMemo(() => new Set(months.map(m => m.key)), [months]);

  /* ── Records that fall inside the selected range ── */
  const recordsInRange = useMemo(
    () => records.filter(r => monthKeysInRange.has(getMonthKey(r.recordedAt))),
    [records, monthKeysInRange]
  );

  /* ────────────── AVERAGE MODE DATA ────────────── */

  const avgChartData = useMemo(
    () => months.map(m => {
      const vals = records
        .filter(r => getMonthKey(r.recordedAt) === m.key)
        .map(r => safeNumber(r[activeMetric.key]))
        .filter(v => v !== null);

      const avg = vals.length
        ? Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2))
        : null;

      return { value: avg, label: m.label };
    }),
    [records, activeMetric.key, months]
  );

  /* ────────────── PER-MONTH MODE DATA ────────────── */
  // Each individual record sorted by date within the range — used for line/bar

  const perMonthChartData = useMemo(() => {
    const sorted = [...recordsInRange].sort(
      (a, b) => new Date(a.recordedAt) - new Date(b.recordedAt)
    );
    return sorted
      .map(r => ({
        value: safeNumber(r[activeMetric.key]),
        label: moment(r.recordedAt).format('DD MMM'),
        rawDate: r.recordedAt,
      }))
      .filter(d => d.value !== null);
  }, [recordsInRange, activeMetric.key]);

  /* ────────────── MONTHLY BREAKDOWN TABLE DATA ────────────── */
  // Group records in range by month, collect per-metric values

  const monthlyTableData = useMemo(() => {
    return months.map(m => {
      const inMonth = recordsInRange.filter(
        r => getMonthKey(r.recordedAt) === m.key
      );

      const metrics = ALL_METRICS.map(met => {
        const vals = inMonth
          .map(r => safeNumber(r[met.key]))
          .filter(v => v !== null);
        return {
          ...met,
          avg: vals.length
            ? Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2))
            : null,
          entries: vals,
          count: vals.length,
        };
      });

      return { ...m, metrics, total: inMonth.length };
    });
  }, [recordsInRange, months]);

  /* Active chart data (depends on dataMode) */
  const activeChartData = dataMode === 'avg' ? avgChartData : perMonthChartData;
  const filteredChartData = activeChartData.filter(d => d.value != null).map(d => ({
    ...d,
    topLabelComponent: () =>
      d.value != null ? <Text style={styles.barValue}>{d.value}</Text> : null,
    dataPointsText: String(d.value),
    textColor: colors.slate700,
    textFontSize: fonts.size.font10,
    textFontFamily: fonts.type.bold
  }));

  /* ── Y-axis max ── */
  const maxValue = useMemo(() => {
    const vals = filteredChartData.map(d => d.value).filter(Boolean);
    return vals.length ? Math.max(...vals) * 1.25 : 10;
  }, [filteredChartData]);

  /* ── Latest value ── */
  const latestEntry = useMemo(() => {
    if (!records.length) return null;
    const sorted = [...records].sort((a, b) => new Date(a.recordedAt) - new Date(b.recordedAt));
    const last = sorted.at(-1);
    return last ? { value: last[activeMetric.key], date: moment(last.recordedAt).format('DD MMM YYYY') } : null;
  }, [records, activeMetric.key]);

  /* ── MoM change ── */
  const momChange = useMemo(() => {
    if (records.length < 2) return null;
    const sorted = [...records].sort((a, b) => new Date(a.recordedAt) - new Date(b.recordedAt));
    const lastVal = Number(sorted.at(-1)?.[activeMetric.key]);
    const prevVal = Number(sorted.at(-2)?.[activeMetric.key]);
    if (!lastVal || !prevVal || prevVal <= 0) return null;
    const diff = lastVal - prevVal;
    const pct = (diff / prevVal) * 100;
    return {
      text: `${Math.abs(pct).toFixed(1)}% ${diff >= 0 ? 'increase' : 'decrease'} since last entry`,
      positive: diff >= 0,
      arrow: diff >= 0 ? '↑' : '↓',
    };
  }, [records, activeMetric]);

  const rangeLabel = RANGES.find(r => r.value === range)?.months
    ? `Last ${RANGES.find(r => r.value === range).months} months`
    : 'All time';

  const initialSpacing = wp(18);
  const endSpacing = wp(18);
  const barSpacing = wp(36);
  const lineSpacing = wp(50);

  // Ensure chart canvas grows with data points so last item is never clipped.
  const barContentWidth = useMemo(() => {
    const count = filteredChartData.length;
    if (count <= 0) return chartWidth;
    const barsWidth = count * wp(28);
    const gapsWidth = Math.max(0, count - 1) * barSpacing;
    const required = initialSpacing + barsWidth + gapsWidth + endSpacing;
    return Math.max(chartWidth, required);
  }, [filteredChartData.length, chartWidth, initialSpacing, endSpacing, barSpacing]);

  const lineContentWidth = useMemo(() => {
    const count = filteredChartData.length;
    if (count <= 0) return chartWidth;
    const required = initialSpacing + Math.max(0, count - 1) * lineSpacing + endSpacing + wp(20);
    return Math.max(chartWidth, required);
  }, [filteredChartData.length, chartWidth, initialSpacing, endSpacing, lineSpacing]);

  /* ══════════════════════ RENDER ══════════════════════ */

  return (
    <View style={styles.container}>

      {/* ── HEADER ── */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>{activeMetric.label} Growth</Text>
          <Text style={styles.headerSub}>
            {dataMode === 'avg' ? 'Monthly average' : 'Per-entry data'} · {rangeLabel}
          </Text>
        </View>

        {/* Bar / Line toggle */}
        <View style={styles.toggleGroup}>
          {['bar', 'line'].map(m => (
            <TouchableOpacity
              key={m}
              onPress={() => setChartMode(m)}
              style={[styles.toggleBtn, chartMode === m && styles.toggleBtnActive]}
            >
              <Text style={[styles.toggleTxt, chartMode === m && styles.toggleTxtActive]}>
                {m === 'bar' ? '▌▌' : '〰'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* ── METRIC CHIPS ── */}
      <View style={styles.chipRow}>
        {ALL_METRICS.map(({ key, label }) => {
          const isActive = activeMetric.key === key;
          return (
            <TouchableOpacity
              key={key}
              onPress={() => !isActive && setActiveMetric({ ...activeMetric, key, label })}
              style={[styles.chip, isActive ? { backgroundColor: colors.blueTheme } : styles.chipInactive]}
            >
              <Text style={[styles.chipText, isActive ? styles.chipTextActive : styles.chipTextInactive]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* ── RANGE CHIPS ── */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.rangeScroll}>
        {RANGES.map(r => (
          <TouchableOpacity
            key={r.value}
            onPress={() => setRange(r.value)}
            style={[styles.rangeChip, range === r.value ? styles.rangeActive : styles.rangeInactive]}
          >
            <Text style={[styles.rangeText, range === r.value ? styles.rangeTextActive : styles.rangeTextInactive]}>
              {r.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* ── DATA MODE TOGGLE ── */}
      <View style={styles.dataModeRow}>
        <TouchableOpacity
          onPress={() => setDataMode('avg')}
          style={[styles.dataModeBtn, dataMode === 'avg' && styles.dataModeBtnActive]}
        >
          <Text style={[styles.dataModeTxt, dataMode === 'avg' && styles.dataModeTxtActive]}>
            📈  Average
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setDataMode('monthly')}
          style={[styles.dataModeBtn, dataMode === 'monthly' && styles.dataModeBtnActive]}
        >
          <Text style={[styles.dataModeTxt, dataMode === 'monthly' && styles.dataModeTxtActive]}>
            📋  Per Month
          </Text>
        </TouchableOpacity>
      </View>

      {/* ── CHART ── */}
      <View style={styles.chartCard} key={`chart-container-${dataMode}-${activeMetric.key}-${range}`}>
        {filteredChartData.length === 0 ? (
          <View style={styles.noDataBox}>
            <Text style={styles.noDataText}>No data for this range</Text>
          </View>
        ) : (
          <GHScrollView horizontal showsHorizontalScrollIndicator={false}>
            {chartMode === 'bar' ? (
              <BarChart
                key={`bar-${dataMode}-${activeMetric.key}-${range}`}
                width={barContentWidth}
                height={hp(180)}
                data={filteredChartData}
                barWidth={wp(28)}
                spacing={barSpacing}
                initialSpacing={initialSpacing}
                endSpacing={endSpacing}
                barBorderRadius={hp(6)}
                yAxisThickness={1}
                xAxisThickness={1}
                yAxisColor={colors.slate200}
                xAxisColor={colors.slate200}
                xAxisLength={barContentWidth - initialSpacing - endSpacing}
                yAxisSide="left"
                yAxisLabelWidth={wp(26)}
                yAxisTextStyle={styles.axisText}
                xAxisLabelTextStyle={styles.axisText}
                hideRules={false}
                rulesType="solid"
                rulesColor={colors.slate100}
                noOfSections={4}
                maxValue={maxValue}
                minValue={0}
                frontColor={colors.blueTheme}
              />
            ) : (
              <LineChart
                key={`line-${dataMode}-${activeMetric.key}-${range}`}
                width={lineContentWidth}
                height={hp(180)}
                data={filteredChartData}
                spacing={lineSpacing}
                initialSpacing={initialSpacing}
                endSpacing={endSpacing}
                yAxisThickness={1}
                xAxisThickness={1}
                yAxisColor={colors.slate200}
                xAxisColor={colors.slate200}
                yAxisSide="left"
                yAxisLabelWidth={wp(26)}
                yAxisTextStyle={styles.axisText}
                xAxisLabelTextStyle={styles.axisText}
                hideRules={false}
                rulesType="solid"
                rulesColor={colors.slate100}
                noOfSections={4}
                maxValue={maxValue}
                color={colors.blueTheme}
                thickness={2}
                dataPointsColor={colors.blueTheme}
                dataPointsRadius={hp(4)}
                curved
                showValuesAsDataPointsText={true}
                textShiftY={-hp(12)}
                textShiftX={-wp(8)}
              />
            )}
          </GHScrollView>
        )}
      </View>

      {/* ══ PER-MONTH TABLE (only in 'monthly' mode) ══ */}
      {dataMode === 'monthly' && (
        <View style={styles.tableSection}>
          <Text style={styles.tableSectionTitle}>Monthly Breakdown</Text>
          <Text style={styles.tableSectionHint}>Average values from records logged in each month.</Text>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderCell, { flex: 1.2, textAlign: 'left' }]}>Month</Text>
            <Text style={[styles.tableHeaderCell, { flex: 1 }]}>Height</Text>
            <Text style={[styles.tableHeaderCell, { flex: 1 }]}>Weight</Text>
            <Text style={[styles.tableHeaderCell, { flex: 1 }]}>Head</Text>
            <Text style={[styles.tableHeaderCell, { flex: 1 }]}>Arm</Text>
          </View>
          {monthlyTableData.map((row, index) => {
            const cell = (metricKey) => row.metrics.find((metric) => metric.key === metricKey)?.avg;
            return (
              <View
                key={row.key}
                style={[styles.tableRow, index % 2 === 0 ? styles.tableRowEven : styles.tableRowOdd]}
              >
                <Text style={[styles.tableCell, styles.tableCellMonth, { flex: 1.2 }]}>{row.label}</Text>
                <Text style={[styles.tableCell, { flex: 1 }]}>{cell('height') ?? '--'}</Text>
                <Text style={[styles.tableCell, { flex: 1 }]}>{cell('weight') ?? '--'}</Text>
                <Text style={[styles.tableCell, { flex: 1 }]}>{cell('headCircumference') ?? '--'}</Text>
                <Text style={[styles.tableCell, { flex: 1 }]}>{cell('armCircumference') ?? '--'}</Text>
              </View>
            );
          })}
        </View>
      )}

      {/* ══ AVERAGE SUMMARY CARD (only in 'avg' mode) ══ */}
      {dataMode === 'avg' && (
        <View style={styles.avgCard}>
          <Text style={styles.avgCardTitle}>📊 Range Summary · {rangeLabel}</Text>
          <View style={styles.avgRow}>
            {ALL_METRICS.map(m => {
              const vals = recordsInRange
                .map(r => safeNumber(r[m.key]))
                .filter(v => v !== null);
              const avg = vals.length
                ? Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2))
                : null;
              const min = vals.length ? Math.min(...vals) : null;
              const max = vals.length ? Math.max(...vals) : null;

              return (
                <View key={m.key} style={[styles.avgBox, { borderTopColor: m.color }]}>
                  <Text style={styles.avgIcon}>{m.icon}</Text>
                  <Text style={[styles.avgLabel, { color: m.color }]}>{m.label.split(' ')[0]}</Text>
                  <Text style={styles.avgStatLabel}>Avg</Text>
                  <Text style={[styles.avgValue, { color: m.color }]}>
                    {avg != null ? `${avg} ${m.unit}` : '--'}
                  </Text>
                  <View style={styles.avgMinMax}>
                    <Text style={styles.avgMinMaxText}>↓ {min ?? '--'}</Text>
                    <Text style={styles.avgMinMaxText}>↑ {max ?? '--'}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* ── LATEST + MOM ── */}
      <View style={styles.summaryRow}>
        <View style={styles.latestBox}>
          <Text style={styles.latestLabel}>Latest</Text>
          <Text style={styles.latestValue}>{latestEntry?.value ?? '--'}</Text>
        </View>

        {momChange && (
          <View style={[styles.momBadge, momChange.positive ? styles.momPositiveBg : styles.momNegativeBg]}>
            <Text style={[styles.momText, momChange.positive ? styles.momPositiveText : styles.momNegativeText]}>
              {momChange.arrow} {momChange.text}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

/* ═══════════════════ STYLES ═══════════════════ */

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.whiteFF,
    borderRadius: hp(18),
    paddingVertical: hp(14),
    paddingHorizontal: wp(14),
    marginTop: hp(16),
    elevation: 4,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: hp(2) },
    shadowOpacity: 0.07,
    shadowRadius: hp(8),
  },

  /* Header */
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: hp(10),
  },
  headerTitle: {
    fontSize: fonts.size.font16,
    fontFamily: fonts.type.semiBold,
    color: colors.black07,
  },
  headerSub: {
    fontSize: fonts.size.font11,
    fontFamily: fonts.type.regular,
    color: colors.grey6A,
    marginTop: hp(2),
  },

  /* Bar/Line toggle */
  toggleGroup: {
    flexDirection: 'row',
    borderRadius: hp(8),
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  toggleBtn: {
    paddingHorizontal: wp(10),
    paddingVertical: hp(5),
    backgroundColor: colors.whiteFF,
  },
  toggleBtnActive: { backgroundColor: colors.blueTheme },
  toggleTxt: { fontSize: fonts.size.font13, color: colors.slate600 },
  toggleTxtActive: { color: colors.whiteFF },

  /* Metric chips */
  chipRow: { flexDirection: 'row', marginBottom: hp(10) },
  chip: {
    height: hp(30),
    minWidth: wp(60),
    paddingHorizontal: wp(10),
    borderRadius: hp(20),
    marginRight: wp(10),
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipInactive: { backgroundColor: colors.greyE8 },
  chipText: { fontSize: fonts.size.font12, fontFamily: fonts.type.semiBold },
  chipTextActive: { color: colors.whiteFF, marginTop: hp(2) },
  chipTextInactive: { color: colors.black07, marginTop: hp(2) },

  /* Range chips */
  rangeScroll: { marginBottom: hp(10) },
  rangeChip: {
    height: hp(28),
    minWidth: wp(48),
    paddingHorizontal: wp(12),
    borderRadius: hp(20),
    marginRight: wp(8),
    justifyContent: 'center',
    alignItems: 'center',
  },
  rangeActive: { backgroundColor: colors.blueTheme },
  rangeInactive: { backgroundColor: colors.slate100 },
  rangeText: { fontSize: fonts.size.font12, fontFamily: fonts.type.semiBold },
  rangeTextActive: { color: colors.whiteFF },
  rangeTextInactive: { color: colors.slate600 },

  /* ── Data Mode Toggle ── */
  dataModeRow: {
    flexDirection: 'row',
    backgroundColor: colors.slate100,
    borderRadius: hp(12),
    padding: hp(3),
    marginBottom: hp(12),
  },
  dataModeBtn: {
    flex: 1,
    paddingVertical: hp(7),
    borderRadius: hp(10),
    alignItems: 'center',
  },
  dataModeBtnActive: {
    backgroundColor: colors.whiteFF,
    elevation: 2,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: hp(1) },
    shadowOpacity: 0.08,
    shadowRadius: hp(4),
  },
  dataModeTxt: { fontSize: fonts.size.font12, fontFamily: fonts.type.medium, color: colors.slate500 },
  dataModeTxtActive: { color: colors.blueTheme, fontFamily: fonts.type.semiBold },

  /* Chart */
  chartCard: {
    backgroundColor: colors.whiteFF,
    borderRadius: hp(14),
    paddingVertical: hp(12),
    paddingHorizontal: wp(8),
  },
  noDataBox: { height: hp(100), justifyContent: 'center', alignItems: 'center' },
  noDataText: { fontSize: fonts.size.font13, fontFamily: fonts.type.medium, color: colors.slate400 },

  axisText: {
    fontSize: fonts.size.font10,
    fontFamily: fonts.type.regular,
    color: colors.slate400,
    textAlign: 'center',
  },
  barValue: {
    fontSize: fonts.size.font10,
    fontFamily: fonts.type.semiBold,
    color: colors.black07,
    marginBottom: hp(4),
  },

  /* ── Monthly Table ── */
  tableSection: {
    marginTop: hp(14),
    backgroundColor: colors.backgroundF5F7,
    borderRadius: hp(14),
    padding: wp(10),
  },
  tableSectionTitle: {
    fontSize: fonts.size.font13,
    fontFamily: fonts.type.semiBold,
    color: colors.slate800,
    marginBottom: hp(2),
  },
  tableSectionHint: {
    fontSize: fonts.size.font10,
    fontFamily: fonts.type.regular,
    color: colors.slate500,
    marginBottom: hp(10),
  },

  tableHeader: {
    flexDirection: 'row',
    backgroundColor: colors.blueTheme,
    borderRadius: hp(8),
    paddingVertical: hp(8),
    paddingHorizontal: wp(8),
    marginBottom: hp(2),
  },
  tableHeaderCell: {
    fontSize: fonts.size.font10,
    fontFamily: fonts.type.bold,
    color: colors.whiteFF,
    textAlign: 'center',
  },

  tableRow: {
    flexDirection: 'row',
    paddingVertical: hp(9),
    paddingHorizontal: wp(8),
    borderRadius: hp(6),
    marginBottom: hp(2),
    alignItems: 'center',
  },
  tableRowEven: { backgroundColor: colors.whiteFF },
  tableRowOdd: { backgroundColor: colors.indigo50 },

  tableCell: {
    fontSize: fonts.size.font11,
    fontFamily: fonts.type.medium,
    textAlign: 'center',
  },
  tableCellMonth: {
    fontFamily: fonts.type.semiBold,
    color: colors.slate800,
    textAlign: 'left',
  },

  tableFooter: {
    flexDirection: 'row',
    backgroundColor: colors.slate800,
    borderRadius: hp(8),
    paddingVertical: hp(9),
    paddingHorizontal: wp(8),
    marginTop: hp(4),
    alignItems: 'center',
  },
  tableFooterCell: {
    fontSize: fonts.size.font11,
    fontFamily: fonts.type.bold,
    color: colors.whiteFF,
    textAlign: 'center',
  },

  /* ── Avg Summary Card ── */
  avgCard: {
    backgroundColor: colors.backgroundF5F7,
    borderRadius: hp(14),
    padding: wp(12),
    marginTop: hp(14),
  },
  avgCardTitle: {
    fontSize: fonts.size.font12,
    fontFamily: fonts.type.semiBold,
    color: colors.slate700,
    marginBottom: hp(10),
  },
  avgRow: { flexDirection: 'row', justifyContent: 'space-between' },
  avgBox: {
    flex: 1,
    backgroundColor: colors.whiteFF,
    borderRadius: hp(12),
    padding: wp(8),
    marginHorizontal: wp(3),
    alignItems: 'center',
    borderTopWidth: hp(3),
    elevation: 1,
  },
  avgIcon: { fontSize: fonts.size.font16, marginBottom: hp(2) },
  avgLabel: { fontSize: fonts.size.font10, fontFamily: fonts.type.semiBold, marginBottom: hp(6) },
  avgStatLabel: { fontSize: fonts.size.font9, fontFamily: fonts.type.medium, color: colors.slate400, textTransform: 'uppercase', letterSpacing: 0.5 },
  avgValue: { fontSize: fonts.size.font14, fontFamily: fonts.type.bold, marginTop: hp(2) },
  avgMinMax: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: hp(6),
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
    paddingTop: hp(4),
  },
  avgMinMaxText: { fontSize: fonts.size.font10, fontFamily: fonts.type.medium, color: colors.slate500 },

  /* ── Latest + MoM ── */
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: hp(14),
  },
  latestBox: {
    backgroundColor: colors.blue2FF,
    paddingHorizontal: wp(12),
    borderRadius: hp(14),
    height: hp(50),
    width: wp(80),
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: hp(7),
  },
  latestLabel: { fontSize: fonts.size.font11, fontFamily: fonts.type.medium, color: colors.green },
  latestValue: { fontSize: fonts.size.font16, fontFamily: fonts.type.semiBold, color: colors.blueTheme },

  momBadge: {
    minWidth: wp(210),
    paddingVertical: hp(6),
    paddingHorizontal: wp(10),
    borderRadius: hp(14),
    justifyContent: 'center',
    alignItems: 'center',
    height: hp(50),
  },
  momText: { fontSize: fonts.size.font11, fontFamily: fonts.type.medium },
  momPositiveBg: { backgroundColor: colors.greenE6 },
  momNegativeBg: { backgroundColor: colors.redFD },
  momPositiveText: { color: colors.green },
  momNegativeText: { color: colors.redC1 },
});
