import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { wp, hp } from '../Common/HeightWidthRation';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';
import { ScrollView as GHScrollView } from 'react-native-gesture-handler';
import { BarChart, LineChart } from 'react-native-gifted-charts';
import { TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

export default function HistoryBarChart({
    data,
    title,
    subtitle,
    yAxisUnit = 'min',
    xAxisLabel = 'Month',
    range,
    onRangeChange,
    dateRangeText,
    isSleep,
}) {
    const [chartMode, setChartMode] = React.useState('bar');
    const screenWidth = Dimensions.get('window').width;

    const chartWidth = useMemo(() => {
        const itemWidth = chartMode === 'bar' ? wp(28) + wp(36) : wp(50);
        const totalWidth = (data.length || 0) * itemWidth + wp(40);
        return Math.max(totalWidth, screenWidth - wp(60));
    }, [data, chartMode, screenWidth]);

    const maxValue = useMemo(() => {
        if (!data.length) return 10;
        return Math.max(...data.map(d => d.value)) * 1.25;
    }, [data]);

    const chartData = useMemo(
        () =>
            data.map(d => {
                const hrs = (d.value / 60).toFixed(1);
                const combinedLabel = isSleep ? `${d.value}m\n${hrs}h` : String(d.value);

                return {
                    ...d,
                    topLabelComponent: () => (
                        <Text style={[styles.barValue, isSleep && { fontSize: fonts.size.font8 }]}>
                            {combinedLabel}
                        </Text>
                    ),
                    dataPointsText: combinedLabel,
                    textColor: colors.slate700,
                    textFontSize: isSleep ? fonts.size.font8 : fonts.size.font10,
                    textFontFamily: fonts.type.bold,
                };
            }),
        [data, isSleep]
    );

    const initialSpacing = wp(18);
    const endSpacing = wp(18);

    return (
        <View style={styles.card}>
            {/* HEADER */}
            <View style={styles.header}>
                <View style={{ flex: 1 }}>
                    <Text style={styles.title}>{title}</Text>
                    <View style={styles.infoRow}>
                        <Icon name="information-outline" size={hp(12)} color={colors.grey6A} />
                        <Text style={styles.disclaimerText}>Max 1 month filter</Text>
                    </View>
                </View>

                <View style={styles.headerRight}>
                    {/* Range Toggle (7D / 30D) */}
                    <View style={[styles.rangeGroup, { marginRight: wp(8) }]}>
                        {['7D', '30D'].map(r => (
                            <TouchableOpacity
                                key={r}
                                onPress={() => onRangeChange?.(r)}
                                style={[styles.rangeBtn, range === r && styles.rangeBtnActive]}
                            >
                                <Text style={[styles.rangeTxt, range === r && styles.rangeTxtActive]}>
                                    {r}
                                </Text>
                            </TouchableOpacity>
                        ))}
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
            </View>

            {dateRangeText && (
                <View style={styles.dateBadge}>
                    <Text style={styles.dateBadgeText}>Timeline: {dateRangeText}</Text>
                </View>
            )}

            {/* CHART */}
            <GHScrollView horizontal showsHorizontalScrollIndicator={false}>
                {chartMode === 'bar' ? (
                    <BarChart
                        key={`history-bar-${title}-${data.length}`}
                        width={chartWidth}
                        height={hp(180)}
                        data={chartData}
                        barWidth={wp(28)}
                        spacing={wp(36)}
                        initialSpacing={initialSpacing}
                        endSpacing={endSpacing}
                        barBorderRadius={6}
                        yAxisThickness={1}
                        xAxisThickness={1}
                        yAxisColor="#E5E7EB"
                        xAxisColor="#E5E7EB"
                        xAxisLength={chartWidth - initialSpacing - endSpacing}
                        yAxisTextStyle={styles.axisText}
                        xAxisLabelTextStyle={styles.axisText}
                        yAxisLabelWidth={wp(26)}
                        yAxisSide="left"
                        hideRules={false}
                        rulesType="solid"
                        rulesColor="#F1F5F9"
                        noOfSections={4}
                        maxValue={maxValue}
                        frontColor={colors.blueTheme}
                    />
                ) : (
                    <LineChart
                        key={`history-line-${title}-${data.length}`}
                        width={chartWidth}
                        height={hp(180)}
                        data={chartData}
                        spacing={wp(50)}
                        initialSpacing={initialSpacing}
                        endSpacing={endSpacing}
                        yAxisThickness={1}
                        xAxisThickness={1}
                        yAxisColor="#E5E7EB"
                        xAxisColor="#E5E7EB"
                        yAxisSide="left"
                        yAxisLabelWidth={wp(26)}
                        yAxisTextStyle={styles.axisText}
                        xAxisLabelTextStyle={styles.axisText}
                        hideRules={false}
                        rulesType="solid"
                        rulesColor="#F1F5F9"
                        noOfSections={4}
                        maxValue={maxValue}
                        color={colors.blueTheme}
                        thickness={2}
                        dataPointsColor={colors.blueTheme}
                        dataPointsRadius={hp(4)}
                        curved
                        showValuesAsDataPointsText={true}
                        textShiftY={-hp(18)}
                        textShiftX={-wp(4)}
                    />
                )}
            </GHScrollView>

            {/* AXIS LABELS */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: wp(10) }}>
                <Text style={styles.yAxisUnit}>
                    Y-Axis: {isSleep ? 'min / hrs' : yAxisUnit}
                </Text>
                <Text style={styles.xAxisLabel}>X-Axis: {xAxisLabel}</Text>
            </View>


        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: colors.whiteFF,
        borderRadius: 18,
        paddingVertical: hp(14),
        paddingHorizontal: wp(14),
        marginBottom: hp(18),

        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 3,
    },


    title: {
        fontSize: fonts.size.font14,
        fontFamily: fonts.type.semiBold,
        color: colors.black07,
    },

    subtitle: {
        fontSize: fonts.size.font11,
        fontFamily: fonts.type.regular,
        color: colors.grey6A,
        marginTop: hp(2),
    },

    axisText: {
        fontSize: fonts.size.font10,
        fontFamily: fonts.type.regular,
        color: '#94A3B8',
        textAlign: 'center',
    },

    barValue: {
        fontSize: fonts.size.font10,
        fontFamily: fonts.type.semiBold,
        color: colors.black07,
        marginBottom: hp(4),
    },

    yAxisUnit: {
        marginTop: hp(4),
        fontSize: fonts.size.font9,
        fontFamily: fonts.type.medium,
        color: '#94A3B8',
    },

    xAxisLabel: {
        marginTop: hp(4),
        fontSize: fonts.size.font9,
        fontFamily: fonts.type.medium,
        color: '#94A3B8',
    },

    dateBadge: {
        backgroundColor: colors.indigo50,
        paddingHorizontal: wp(10),
        paddingVertical: hp(4),
        borderRadius: 8,
        alignSelf: 'flex-start',
        marginBottom: hp(12),
        borderWidth: 1,
        borderColor: '#E0E7FF',
    },

    dateBadgeText: {
        fontSize: fonts.size.font10,
        fontFamily: fonts.type.bold,
        color: colors.blueTheme,
    },

    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: hp(2),
    },

    disclaimerText: {
        fontSize: fonts.size.font9,
        fontFamily: fonts.type.regular,
        color: colors.grey6A,
        marginLeft: wp(4),
    },

    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
    },

    /* Bar/Line toggle */
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: hp(12),
    },
    toggleGroup: {
        flexDirection: 'row',
        borderRadius: hp(6),
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: colors.slate200,
        marginLeft: wp(8),
    },
    toggleBtn: {
        paddingHorizontal: wp(10),
        paddingVertical: hp(5),
        backgroundColor: colors.whiteFF,
    },
    toggleBtnActive: { backgroundColor: colors.blueTheme, borderColor: colors.blueTheme },
    toggleTxt: { fontSize: fonts.size.font11, color: colors.slate600 },
    toggleTxtActive: { color: colors.whiteFF },

    /* Range Toggle */
    rangeGroup: {
        flexDirection: 'row',
        backgroundColor: colors.slate100,
        borderRadius: hp(6),
        padding: hp(2),
    },
    rangeBtn: {
        paddingHorizontal: wp(10),
        paddingVertical: hp(4),
        borderRadius: hp(4),
    },
    rangeBtnActive: {
        backgroundColor: colors.whiteFF,
        elevation: 1,
    },
    rangeTxt: {
        fontSize: fonts.size.font10,
        fontFamily: fonts.type.bold,
        color: colors.slate500,
    },
    rangeTxtActive: {
        color: colors.blueTheme,
    },
});
