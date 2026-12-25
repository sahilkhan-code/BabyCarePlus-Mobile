import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Modal,
    Image,
} from 'react-native';

import { Calendar } from 'react-native-calendars';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';
import { hp, wp } from './HeightWidthRation';
import moment from 'moment';
import images from '../../utils/images';

export default function CustomDatePicker({
    visible,
    fromDate,
    toDate,
    onApply,
    onClose,
    maxDate
}) {

    const [tempFrom, setTempFrom] = useState(fromDate);
    const [tempTo, setTempTo] = useState(toDate);

    useEffect(() => {
        if (visible) {
            setTempFrom(fromDate || null);
            setTempTo(toDate || null);
        }
    }, [visible, fromDate, toDate]);

    const onDayPress = day => {
        const selected = moment(day.dateString, 'YYYY-MM-DD', true).toDate();

        // No from OR both selected → start new range
        if (!tempFrom || (tempFrom && tempTo)) {
            setTempFrom(selected);
            setTempTo(null);
            return;
        }

        // Selecting TO
        if (selected < tempFrom) {
            setTempFrom(selected);
            setTempTo(null);
        } else {
            setTempTo(selected);
        }
    };

    const markedDates = () => {
        const marks = {};

        if (tempFrom) {
            const start = moment(tempFrom);
            const end = tempTo ? moment(tempTo) : start;

            for (
                let m = moment(start);
                m.isSameOrBefore(end);
                m.add(1, 'days')
            ) {
                const key = m.format('YYYY-MM-DD');
                marks[key] = {
                    color: colors.blueTheme,
                    textColor: colors.whiteFF,
                };
            }

            marks[start.format('YYYY-MM-DD')] = {
                startingDay: true,
                color: colors.blueTheme,
                textColor: colors.whiteFF,
            };

            if (tempTo) {
                marks[end.format('YYYY-MM-DD')] = {
                    endingDay: true,
                    color: colors.blueTheme,
                    textColor: colors.whiteFF,
                };
            }
        }

        return marks;
    };

    return (
        <Modal visible={visible} transparent animationType="slide">
            <View style={styles.overlay}>
                <View style={styles.container}>
                    {/* HEADER */}
                    <View style={styles.header}>
                        <Text style={styles.title}>Select Date Range</Text>
                        <TouchableOpacity style={{ backgroundColor: colors.redC1, height: hp(25), width: wp(30), justifyContent: 'center', alignItems: 'center', borderRadius: 50 }} onPress={onClose}>
                            {/* <Text style={styles.close}></Text> */}
                            <Image source={images.closeWhite} resizeMode='contain' style={{ height: hp(15), width: wp(15) }} />
                        </TouchableOpacity>
                    </View>

                    {/* SELECTED RANGE */}
                    <View style={styles.rangeRow}>
                        <View>
                            <Text style={styles.label}>FROM</Text>
                            <Text style={styles.value}>
                                {tempFrom ? moment(tempFrom).format('DD MMM YYYY') : '--'}
                            </Text>
                        </View>

                        <View>
                            <Text style={styles.label}>TO</Text>
                            <Text style={styles.value}>
                                {tempTo ? moment(tempTo).format('DD MMM YYYY') : '--'}
                            </Text>
                        </View>
                    </View>

                    {/* CALENDAR */}
                    <Calendar
                        markingType="period"
                        markedDates={markedDates()}
                        onDayPress={onDayPress}
                        maxDate={maxDate}
                        theme={{
                            todayTextColor: colors.blueTheme,
                            arrowColor: colors.blueTheme,
                            textDayFontFamily: fonts.type.regular,
                            textMonthFontFamily: fonts.type.semiBold,
                            textDayHeaderFontFamily: fonts.type.medium,
                        }}
                    />

                    {/* ACTIONS */}
                    <View style={styles.footer}>
                        <TouchableOpacity onPress={onClose} style={styles.cancelBtn}>
                            <Text style={styles.cancelText}>Cancel</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[
                                styles.applyBtn,
                                !tempFrom && styles.disabled,
                            ]}
                            disabled={!tempFrom}
                            onPress={() => {
                                onApply(tempFrom, tempTo || tempFrom);
                                onClose();
                            }}
                        >
                            <Text style={styles.applyText}>Apply</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.35)',
        justifyContent: 'flex-end',
    },

    container: {
        backgroundColor: colors.whiteFF,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: wp(16),
    },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: hp(10),
    },

    title: {
        fontSize: fonts.size.font16,
        fontFamily: fonts.type.semiBold,
        color: colors.black07,
    },

    close: {
        fontSize: fonts.size.font18,
        color: colors.grey6A,
    },

    rangeRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: hp(10),
    },

    label: {
        fontSize: fonts.size.font10,
        color: colors.grey6A,
    },

    value: {
        fontSize: fonts.size.font13,
        fontFamily: fonts.type.semiBold,
        color: colors.black07,
    },

    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: hp(14),
    },

    cancelBtn: {
        paddingVertical: hp(10),
        paddingHorizontal: wp(20),
    },

    cancelText: {
        fontSize: fonts.size.font14,
        color: colors.grey6A,
    },

    applyBtn: {
        backgroundColor: colors.blueTheme,
        paddingVertical: hp(10),
        paddingHorizontal: wp(24),
        borderRadius: 12,
    },

    applyText: {
        fontSize: fonts.size.font14,
        fontFamily: fonts.type.semiBold,
        color: colors.whiteFF,
    },

    disabled: {
        opacity: 0.4,
    },
});
