import React, { useContext, useEffect, useMemo, useState } from 'react';
import {
    View,
    Text,
    ScrollView,
    Image,
    TouchableOpacity,
    StyleSheet,
    RefreshControl,
} from 'react-native';

import { AuthContext } from '../../context/AuthContext';
import { useFocusEffect, useNavigation } from '@react-navigation/native';

import useDashboardData from '../../hooks/useDashboardData';
import calculateAgeText from '../../utils/calculateAge';
import { timeAgo } from '../../components/Common/timeAgo';
import ActionButton from '../../components/Common/ActionButton';
import images from '../../utils/images';
import { hp, wp } from '../../components/Common/HeightWidthRation';
import moment from 'moment';
import { formatNextDose } from '../../utils/medicineTimeUtils';
import Colors from '../../theme/colors';
import Fonts from '../../theme/fonts';
import { FeedRunningContext } from '../../context/FeedRunningContext';
import { SleepRunningContext } from '../../context/SleepRunningContext';
import FeedSheet from '../../components/Common/FeedSheet';
import SleepTrackerSheet from '../../components/Common/SleepTrackerSheet';
import useDailyTracker from '../../hooks/useDailyTracker';
import DiaperSheet from '../../components/Common/DiaperSheet';
import CaregiverChatSheet from '../../components/Common/CaregiverChatSheet';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import DashboardSkeleton from '../../components/Common/DashboardSkeleton';
import { useAppTheme, useThemedStyles } from '../../context/AppThemeContext';
import eventBus from '../../utils/eventBus';
import { canEditChildData } from '../../utils/childPermissions';
import resolveMediaUri from '../../utils/resolveMediaUri';

const getActivityIcon = (type) => {
    switch (type?.toLowerCase()) {
        case 'feed':
        case 'feeding': return images['feeding-bottle'];
        case 'sleep':
        case 'sleeping': return images.sleeping;
        case 'diaper': return images.diapers;
        case 'growth': return images.growth;
        case 'vaccine': return images.vaccination;
        case 'reminder': return images.reminder;
        default: return images.note;
    }
};

const getActivityColor = (type) => {
    switch (type?.toLowerCase()) {
        case 'feed':
        case 'feeding': return '#E3F2FD';
        case 'sleep':
        case 'sleeping': return '#EDE7F6';
        case 'diaper': return '#E8F5E9';
        case 'growth': return '#FFF3E0';
        case 'vaccine': return '#F3E5F5';
        case 'reminder': return '#E1F5FE';
        default: return '#F1F5F9';
    }
};

const GENDER_LABELS = {
    MALE: 'Boy',
    FEMALE: 'Girl',
};

const toActorFirstName = (value) => {
    const raw = String(value || '').trim();
    if (!raw) return '';
    const left = raw.includes('@') ? raw.split('@')[0] : raw;
    const first = left.split(/[.\s_-]+/).filter(Boolean)[0] || left;
    return first.charAt(0).toUpperCase() + first.slice(1);
};

const parseActivityLabel = (label) => {
    const text = String(label || '').trim();
    const byMatch = text.match(/^(.*?)\s+by\s+(.+)$/i);
    if (byMatch) {
        return { main: byMatch[1].trim(), actor: toActorFirstName(byMatch[2]) };
    }

    const splitMatch = text.match(/^(.*?)[\s–-]+(.+)$/);
    if (splitMatch) {
        return { main: splitMatch[1].trim(), actor: splitMatch[2].trim() };
    }

    return { main: text, actor: null };
};

const formatActivityTime = (date) => {
    if (!date) return '';
    return moment(date).format('h:mm A');
};

const formatSleepDuration = (sleepMin) => {
    if (!sleepMin) return null;
    const hrs = Math.floor(sleepMin / 60);
    const mins = sleepMin % 60;
    if (hrs && mins) return `${hrs}h ${mins}m`;
    if (hrs) return `${hrs}h`;
    return `${mins}m`;
};

const getDueLabel = (date) => {
    if (!date) return null;

    const dueDate = moment(date.slice(0, 10), 'YYYY-MM-DD');
    const diffDays = dueDate.diff(moment().startOf('day'), 'days');

    if (diffDays < 0) return 'Overdue';
    if (diffDays === 0) return 'Due today';
    if (diffDays === 1) return 'Due tomorrow';
    if (diffDays <= 7) return `Due in ${diffDays} day${diffDays === 1 ? '' : 's'}`;
    if (diffDays <= 30) {
        const weeks = Math.ceil(diffDays / 7);
        return `Due in ${weeks} week${weeks === 1 ? '' : 's'}`;
    }
    if (diffDays < 365) {
        const months = Math.ceil(diffDays / 30);
        return `Due in ${months} month${months === 1 ? '' : 's'}`;
    }

    const years = Math.ceil(diffDays / 365);
    return `Due in ${years} year${years === 1 ? '' : 's'}`;
};

export default function DashboardScreen() {
    const navigation = useNavigation();
    const { user, activeChild } = useContext(AuthContext);
    const { colors } = useAppTheme();
    const styles = useThemedStyles(createStyles);

    const feed = useContext(FeedRunningContext);
    const sleep = useContext(SleepRunningContext);
    const feeding = feed.running && feed.childId === activeChild?.id;
    const sleeping = sleep.running && sleep.childId === activeChild?.id;
    const tracker = useDailyTracker();
    const [feedOpen, setFeedOpen] = useState(false);
    const [sleepOpen, setSleepOpen] = useState(false);
    const [diaperOpen, setDiaperOpen] = useState(false);
    const [chatOpen, setChatOpen] = useState(false);

    const age = calculateAgeText(activeChild?.dateOfBirth);
    const dashboard = useDashboardData(activeChild?.id);
    const { refetch } = dashboard;
    const childPhoto = dashboard.activeChild?.id === activeChild?.id
        ? dashboard.activeChild?.profilePic
        : activeChild?.profilePic;
    const canEditCurrentChild = canEditChildData(activeChild);
    const genderLabel = GENDER_LABELS[activeChild?.gender] || activeChild?.gender;

    const safeRecentActivity = useMemo(() => {
        const rows = Array.isArray(dashboard?.recentActivity) ? dashboard.recentActivity : [];
        return rows.map((item) => {
            const parsed = parseActivityLabel(item?.label);
            return {
                ...item,
                ...parsed,
                subtitle:
                    item?.subtitle ||
                    item?.details ||
                    item?.description ||
                    (parsed.actor ? `By ${parsed.actor}` : null),
                time: formatActivityTime(item?.date),
            };
        });
    }, [dashboard?.recentActivity]);

    //   const overviewItems = useMemo(() => {
    //     const last = dashboard?.last || {};
    //     const today = dashboard?.today || {};
    //     const growth = dashboard?.lastGrowth;
    //     const sleepToday = formatSleepDuration(today.sleepMin);

    //     return [
    //       {
    //         key: 'feeding',
    //         title: 'Feeding',
    //         icon: images['feeding-bottle'],
    //         bgColor: '#E3F2FD',
    //         line1: last.feedAt ? timeAgo(last.feedAt, 'past') : 'Not logged',
    //         line2: last.feedType || (today.feeds ? `${today.feeds} today` : 'No feeds yet'),
    //         onPress: canEditCurrentChild ? () => setFeedOpen(true) : null,
    //       },
    //       {
    //         key: 'sleep',
    //         title: 'Sleep',
    //         icon: images.sleeping,
    //         bgColor: '#EDE7F6',
    //         line1: last.sleepAt ? timeAgo(last.sleepAt, 'past') : 'Not logged',
    //         line2: sleepToday || 'No sleep yet',
    //         onPress: canEditCurrentChild ? () => setSleepOpen(true) : null,
    //       },
    //       {
    //         key: 'diaper',
    //         title: 'Diaper',
    //         icon: images.diapers,
    //         bgColor: '#E8F5E9',
    //         line1: last.diaperAt ? timeAgo(last.diaperAt, 'past') : 'Not logged',
    //         line2: last.diaperType || (today.diapers ? `${today.diapers} today` : 'None yet'),
    //         onPress: canEditCurrentChild ? () => setDiaperOpen(true) : null,
    //       },
    //       {
    //         key: 'growth',
    //         title: 'Growth',
    //         icon: images.growth,
    //         bgColor: '#FFF3E0',
    //         line1: growth?.recordedAt ? moment(growth.recordedAt).fromNow() : 'Not logged',
    //         line2: growth ? `${growth.weight} kg | ${growth.height} cm` : 'No records yet',
    //         onPress: () => navigation.navigate('Growth'),
    //       },
    //     ];
    //   }, [dashboard?.last, dashboard?.today, dashboard?.lastGrowth, canEditCurrentChild, navigation]);

    const overviewItems = useMemo(() => {
        const last = dashboard?.last || {};
        const today = dashboard?.today || {};
        const growth = dashboard?.lastGrowth;
        const sleepToday = formatSleepDuration(today.sleepMin);

        return [
            {
                key: 'feeding',
                title: feeding ? 'Nursing' : 'Last Feeding',
                icon: images['feeding-bottle'],

                bgColor: '#EDF7FF',
                iconBg: '#FFFFFF',

                primaryColor: '#2B8CF6',
                secondaryColor: '#7AA9D9',

                line1: feeding ? (feed.paused ? 'Paused' : 'Ongoing') : last.feedAt
                    ? moment(last.feedAt).format('h:mm A')
                    : '--',

                line2: feeding ? 'Tap to open' : last.feedAt
                    ? timeAgo(last.feedAt, 'past')
                    : 'No feeding yet',

                onPress: canEditCurrentChild ? () => setFeedOpen(true) : null,
            },

            {
                key: 'sleep',
                title: sleeping ? 'Sleep' : 'Last Nap',
                icon: images.sleeping,

                bgColor: '#F4F0FF',
                iconBg: '#FFFFFF',

                primaryColor: '#7C5CFF',
                secondaryColor: '#A293D6',

                line1: sleeping ? (sleep.paused ? 'Paused' : 'Ongoing') : sleepToday || 'No sleep yet',

                line2: sleeping ? 'Tap to open' : last.sleepAt
                    ? timeAgo(last.sleepAt, 'past')
                    : 'No sleep yet',
                onPress: canEditCurrentChild ? () => setSleepOpen(true) : null,
            },

            {
                key: 'diaper',
                title: 'Last Diaper',
                icon: images.diapers,

                bgColor: '#F0FFF6',
                iconBg: '#FFFFFF',

                primaryColor: '#22C55E',
                secondaryColor: '#7CBF9A',

                line1: last.diaperAt
                    ? moment(last.diaperAt).format('h:mm A')
                    : '--',

                line2: last.diaperType || 'Not logged',

                onPress: canEditCurrentChild ? () => setDiaperOpen(true) : null,
            },

            {
                key: 'growth',
                title: 'Weight',
                icon: images.growth,

                bgColor: '#FFF9E8',
                iconBg: '#FFFFFF',

                primaryColor: '#F59E0B',
                secondaryColor: '#D6B26B',

                line1: growth ? `${growth.weight} kg` : '--',

                line2: growth?.recordedAt
                    ? moment.utc(growth.recordedAt).format('D MMM YYYY')
                    : 'No record',

                onPress: () => navigation.navigate('Growth'),
            },
        ];
    }, [
        feeding, sleeping, feed.paused, sleep.paused,
        dashboard?.last,
        dashboard?.today,
        dashboard?.lastGrowth,
        canEditCurrentChild,
        navigation,
    ]);


    const nextMedicine = dashboard?.nextMedicine;
    const nextVaccine = dashboard?.nextVaccine;

    useFocusEffect(
        React.useCallback(() => {
            refetch();
        }, [refetch])
    );

    useEffect(() => {
        const onChildSync = (payload) => {
            const eventChildId = Number(payload?.childId);
            if (!activeChild?.id || eventChildId !== Number(activeChild.id)) return;
            refetch();
        };

        eventBus.on('CHILD_SYNC', onChildSync);
        eventBus.on('OFFLINE_SYNCED', refetch);
        return () => {
          eventBus.off('CHILD_SYNC', onChildSync);
          eventBus.off('OFFLINE_SYNCED', refetch);
        };
    }, [activeChild?.id, refetch]);

    if (dashboard.loading) {
        return <DashboardSkeleton />;
    }

    if (!activeChild) {
        return (
            <View style={styles.emptyContainer}>
                <Image
                    source={images.babyProfile}
                    resizeMode="contain"
                    style={styles.emptyImage}
                />
                <Text style={styles.emptyTitle}>No child selected</Text>
                <Text style={styles.emptySubTitle}>
                    Please add or select a child to view the dashboard.
                </Text>
                <TouchableOpacity
                    onPress={() => navigation.navigate('Profile')}
                    style={styles.emptyButton}
                >
                    <Text style={styles.emptyButtonText}>Add / Select Child</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <ScrollView
            keyboardShouldPersistTaps="handled"
            style={styles.container}
            contentContainerStyle={styles.contentContainer}
            showsVerticalScrollIndicator={false}
            refreshControl={
                <RefreshControl
                    refreshing={dashboard.loading}
                    onRefresh={refetch}
                    colors={[colors.blueTheme]}
                />
            }
        >
            {/* HEADER */}
            <View style={styles.headerRow}>
                <Image
                    source={
                        childPhoto
                            ? { uri: resolveMediaUri(childPhoto) }
                            : images.babyProfile
                    }
                    style={styles.headerAvatar}
                />
                <View style={styles.headerTextWrap}>
                    <Text style={styles.headerName}>{activeChild.name}</Text>
                    <Text style={styles.headerMeta}>
                        {age}{genderLabel ? ` · ${genderLabel}` : ''}
                    </Text>
                </View>
                <TouchableOpacity style={styles.chatBtn} onPress={() => setChatOpen(true)}>
                    <Icon name="message-text-outline" size={22} color={colors.blueTheme} />
                </TouchableOpacity>
            </View>

            {/* TODAY OVERVIEW */}
            <View style={styles.overviewCard}>
                <Text style={styles.overviewTitle}>Today Overview</Text>
                <View style={styles.overviewGrid}>
                    {overviewItems.map((item) => {
                        const Wrapper = item.onPress ? TouchableOpacity : View;
                        return (
                            <Wrapper
                                key={item.key}
                                style={[
                                    styles.overviewItem,
                                    { backgroundColor: item.bgColor },
                                ]}                {...(item.onPress ? { onPress: item.onPress, activeOpacity: 0.7 } : {})}
                            >
                                <View style={[
                                    styles.overviewIconWrap,
                                    { backgroundColor: item.iconBg },
                                ]}>
                                    <Image source={item.icon} style={styles.overviewIcon} />
                                </View>
                                <View>
                                    <Text
                                        style={[
                                            styles.overviewItemTitle,
                                            { color: item.secondaryColor },
                                        ]}>{item.title}</Text>
                                    <Text
                                        style={[
                                            styles.overviewLine1,
                                            { color: item.primaryColor },
                                        ]}>{item.line1}</Text>
                                    <Text style={styles.overviewLine2}>{item.line2}</Text>
                                </View>
                            </Wrapper>
                        );
                    })}
                </View>
            </View>

            {/* NEXT MEDICINE / NEXT VACCINE */}
            <View style={styles.medCombinedCard}>
                <View style={styles.medSection}>
                    <View style={styles.medSectionHeader}>
                        <View style={[styles.medIconWrap, { backgroundColor: '#FFF3E0' }]}>
                            <Icon name="pill" size={30} color="#F59E0B" />
                        </View>
                        <Text style={styles.medSectionTitle}>Next Medicine</Text>
                    </View>
                    {nextMedicine ? (
                        <View style={styles.medSectionContent}>
                            <Text style={styles.medSectionName} numberOfLines={2} ellipsizeMode="tail">
                                {nextMedicine.name}
                            </Text>
                            <View style={styles.medSectionTimeBox}>
                                <Text style={[styles.medSectionTime, { color: '#F59E0B' }]}>
                                    {formatNextDose(nextMedicine.scheduledAt)}
                                </Text>
                            </View>
                        </View>
                    ) : (
                        <Text style={styles.medEmpty}>None scheduled</Text>
                    )}
                </View>

                <View style={styles.medDivider} />

                <View style={styles.medSection}>
                    <View style={styles.medSectionHeader}>
                        <View style={[styles.medIconWrap, { backgroundColor: '#E3F2FD' }]}> 
                            <Image source={images.vaccination} style={styles.medIconImg} />
                        </View>
                        <Text style={styles.medSectionTitle}>Next Vaccine</Text>
                    </View>
                    {nextVaccine ? (
                        <View style={styles.medSectionContent}>
                            <Text style={styles.medSectionName} numberOfLines={2} ellipsizeMode="tail">
                                {nextVaccine.name}
                            </Text>
                            <View style={styles.medSectionTimeBox}>
                                <Text style={[styles.medSectionTime, { color: '#3B82F6' }]}>      
                                    {getDueLabel(nextVaccine.dueDate)}
                                </Text>
                            </View>
                        </View>
                    ) : (
                        <Text style={styles.medEmpty}>None scheduled</Text>
                    )}
                </View>
            </View>

            {/* ACTIVITY STREAK */}
            <View style={styles.streakCard}>
                <Text style={styles.streakTitle}>Activity Streak</Text>
                <View style={styles.streakStatsRow}>
                    <View style={styles.streakStatBox}>
                        <Text style={styles.streakStatLabel}>Current Streak</Text>
                        <Text style={styles.streakStatValue}>
                            {dashboard?.streak?.current ?? 0} <Text style={styles.streakStatUnit}>Days</Text>
                        </Text>
                    </View>

                    <View style={styles.streakFlameWrap}>
                        <Icon name="fire" size={26} color="#F97316" />
                    </View>

                    <View style={[styles.streakStatBox, { alignItems: 'flex-end' }]}>
                        <Text style={styles.streakStatLabel}>Best Streak</Text>
                        <Text style={styles.streakStatValue}>
                            {dashboard?.streak?.best ?? 0} <Text style={styles.streakStatUnit}>Days</Text>
                        </Text>
                    </View>
                </View>
            </View>

            {/* QUICK ACTIONS */}
            <View style={styles.actionsContainer}>
                <Text style={styles.actionsTitle}>Quick Actions</Text>
                {!canEditCurrentChild ? (
                    <Text style={styles.viewerHint}>Viewer mode: read-only child data</Text>
                ) : null}

                <View style={styles.actionsGrid}>
                    {canEditCurrentChild ? (
                        <>
                            <ActionButton
                                title="Feed"
                                icon={images['feeding-bottle']}
                                onPress={() => setFeedOpen(true)}
                                backgroundColor="#E3F2FD"
                                style={{ width: '31%', marginBottom: hp(12) }}
                            />
                            <ActionButton
                                title="Sleep"
                                icon={images.sleeping}
                                onPress={() => setSleepOpen(true)}
                                backgroundColor="#EDE7F6"
                                style={{ width: '31%', marginBottom: hp(12) }}
                            />
                            <ActionButton
                                title="Diaper"
                                icon={images.diapers}
                                onPress={() => setDiaperOpen(true)}
                                backgroundColor="#E8F5E9"
                                style={{ width: '31%', marginBottom: hp(12) }}
                            />
                        </>
                    ) : null}

                    {/* <ActionButton
                        title="Vaccines"
                        icon={images.vaccination}
                        onPress={() => navigation.navigate('Vaccines')}
                        backgroundColor="#F3E5F5"
                        style={{ width: '31%', marginBottom: hp(12) }}
                    />
                    <ActionButton
                        title="Growth"
                        icon={images.growth}
                        onPress={() => navigation.navigate('Growth')}
                        backgroundColor="#FFF3E0"
                        style={{ width: '31%', marginBottom: hp(12) }}
                    /> */}
                    <ActionButton
                        title="History"
                        icon={images.note}
                        onPress={() => navigation.navigate('HistoryScreen')}
                        backgroundColor="#E0F7FA"
                        style={{ width: '31%', marginBottom: hp(12) }}
                    />
                    {/* <ActionButton
                        title="Baby Week"
                        icon={images['happy-face']}
                        onPress={() => navigation.navigate('BabyWeekScreen')}
                        backgroundColor="#E0F7FA"
                        style={{ width: '31%', marginBottom: hp(12) }}
                    /> */}
                </View>
            </View>

            {/* RECENT ACTIVITY */}
            <View style={styles.recentSection}>
                <View style={styles.todayHeader}>
                    <Text style={styles.todayTitle}>Recent Activity</Text>
                    <TouchableOpacity onPress={() => navigation.navigate('HistoryScreen')}>
                        <Text style={styles.seeAllText}>See All</Text>
                    </TouchableOpacity>
                </View>

                {!safeRecentActivity.length ? (
                    <View style={styles.noActivityBox}>
                        <Text style={styles.noActivityText}>No recent activities logged</Text>
                    </View>
                ) : (
                    <View style={styles.activityListCard}>
                        {safeRecentActivity.slice(0, 5).map((item, index) => {
                            const type = item.type?.toLowerCase() || 'note';
                            const icon = getActivityIcon(type);
                            const bgColor = getActivityColor(type);
                            const lastItem = index === safeRecentActivity.slice(0, 5).length - 1;

                            return (
                                <View key={index} style={styles.activityRow}>
                                    <View style={styles.activityLeft}>
                                        <View style={styles.activityLeftInner}>
                                            <View style={[styles.activityIconBox, { backgroundColor: bgColor }]}> 
                                                <Image source={icon} style={styles.activityIcon} />
                                            </View>
                                            {!lastItem && (
                                                <View style={[styles.activityConnector, { backgroundColor: bgColor }]} />
                                            )}
                                        </View>
                                    </View>

                                    <View style={styles.activityInfo}>
                                        <Text style={styles.activityLabel}>{item.main}</Text>
                                        {item.subtitle ? (
                                            <Text style={styles.activitySubtitle}>{item.subtitle}</Text>
                                        ) : null}
                                    </View>

                                    <Text style={styles.activityTime}>{item.time}</Text>
                                </View>
                            );
                        })}
                    </View>
                )}
            </View>

            {canEditCurrentChild ? (
                <>
                    <FeedSheet
                        visible={feedOpen}
                        onClose={() => setFeedOpen(false)}
                        onSave={() => refetch()}
                    />
                    <SleepTrackerSheet
                        visible={sleepOpen}
                        sleeping={tracker.sleeps.some(s => !s.end)}
                        onStart={() => { tracker.startSleep(); refetch(); }}
                        onStop={() => { tracker.stopSleep(); refetch(); }}
                        onClose={() => setSleepOpen(false)}
                    />
                    <DiaperSheet
                        visible={diaperOpen}
                        onClose={() => setDiaperOpen(false)}
                        onSave={() => refetch()}
                    />
                </>
            ) : null}

            <CaregiverChatSheet visible={chatOpen} onClose={() => setChatOpen(false)} />
        </ScrollView>
    );
}

/* ================= STYLES ================= */

const createStyles = (colors) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.backgroundF5F7,
    },
    contentContainer: {
        padding: hp(16),
    },

    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: hp(18),
        borderWidth: 1,
        backgroundColor: Colors.whiteFF,
        borderColor: Colors.greyD5,
        borderRadius: wp(16),
        padding: hp(12),
    },
    headerAvatar: {
        width: wp(58),
        height: wp(58),
        borderRadius: wp(50),
        backgroundColor: '#fff',
        // borderColor: 'green',
        // borderWidth: 2,
    },
    headerTextWrap: {
        flex: 1,
        marginLeft: wp(12),
    },
    headerName: {
        fontFamily: Fonts.type.bold,
        fontSize: Fonts.size.font18,
        color: colors.black07,
    },
    headerMeta: {
        marginTop: hp(2),
        fontFamily: Fonts.type.regular,
        fontSize: Fonts.size.font12,
        color: Colors.grey69,
    },
    chatBtn: {
        width: hp(40),
        height: hp(40),
        borderRadius: hp(20),
        backgroundColor: Colors.blue2FF || '#EFF6FF',
        justifyContent: 'center',
        alignItems: 'center',
    },

    overviewCard: {
        backgroundColor: Colors.whiteFF,
        borderRadius: wp(18),
        padding: hp(9),
        paddingTop: hp(16),
        marginBottom: hp(16),
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 3,
    },
    overviewTitle: {
        fontFamily: Fonts.type.semiBold,
        fontSize: Fonts.size.font16,
        color: colors.black07,
        marginBottom: hp(14),
    },
    overviewGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    //   overviewItem: {
    //     width: '48%',
    //     backgroundColor: 'white',
    //     borderRadius: 18,
    //     padding: hp(14),
    //     marginBottom: hp(12),
    //     borderWidth: 1.5,
    //     borderColor: '#EEF2F7',
    //     flexDirection: 'row',
    //     alignItems: 'center',
    //   },
    //   overviewIconWrap: {
    //     width: wp(44),
    //     height: wp(44),
    //     borderRadius: wp(14),
    //     justifyContent: 'center',
    //     alignItems: 'center',
    //     marginRight: wp(10),
    //   },
    overviewIcon: {
        width: wp(22),
        height: wp(22),
        resizeMode: 'contain',
    },
    medCombinedCard: {
        backgroundColor: Colors.whiteFF,
        borderRadius: wp(18),
        // padding: hp(16),
        marginBottom: hp(16),
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 3,
    },
    medSection: {
        paddingVertical: hp(12),
        marginHorizontal: hp(16),
    },
    medSectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: hp(12),
    },
    medSectionTitle: {
        fontFamily: Fonts.type.semiBold,
        fontSize: Fonts.size.font14,
        color: colors.black07,
        marginLeft: wp(10),
    },
    medSectionContent: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    medSectionName: {
        flex: 1,
        fontFamily: Fonts.type.semiBold,
        fontSize: Fonts.size.font14,
        color: colors.black07,
        lineHeight: Fonts.size.font18,
    },
    medSectionTimeBox: {
        width: wp(100),
        justifyContent: 'center',
        alignItems: 'flex-end',
        paddingLeft: wp(12),
    },
    medSectionTime: {
        fontFamily: Fonts.type.semiBold,
        fontSize: Fonts.size.font12,
        textAlign: 'right',
    },
    medDivider: {
        marginTop: hp(8),
        marginBottom: hp(8),
        borderWidth: 0.2,
        borderColor: Colors.greyD5,
    },
    medIconWrap: {
        width: wp(50),
        height: wp(50),
        borderRadius: wp(12),
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: wp(5),
    },
    medIconImg: {
        width: wp(28),
        height: wp(28),
        resizeMode: 'contain',
    },
    medEmpty: {
        fontFamily: Fonts.type.regular,
        fontSize: Fonts.size.font12,
        color: Colors.grey69,
        marginTop: hp(2),
    },

    streakCard: {
        backgroundColor: Colors.whiteFF,
        borderRadius: wp(18),
        padding: hp(16),
        marginBottom: hp(16),
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 3,
    },
    streakTitle: {
        fontFamily: Fonts.type.semiBold,
        fontSize: Fonts.size.font16,
        color: colors.black07,
        marginBottom: hp(14),
    },
    streakStatsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    streakStatBox: {
        flex: 1,
    },
    streakStatLabel: {
        fontFamily: Fonts.type.regular,
        fontSize: Fonts.size.font12,
        color: Colors.grey69,
        marginBottom: hp(4),
    },
    streakStatValue: {
        fontFamily: Fonts.type.bold,
        fontSize: Fonts.size.font18,
        color: colors.black07,
    },
    streakStatUnit: {
        fontFamily: Fonts.type.regular,
        fontSize: Fonts.size.font13,
        color: Colors.grey69,
    },
    streakFlameWrap: {
        width: wp(56),
        height: wp(56),
        borderRadius: wp(28),
        backgroundColor: '#FFF1E6',
        justifyContent: 'center',
        alignItems: 'center',
        marginHorizontal: wp(12),
    },

    actionsContainer: {
        backgroundColor: Colors.whiteFF,
        borderRadius: wp(16),
        padding: hp(16),
        marginBottom: hp(16),
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 3,
    },
    actionsTitle: {
        fontSize: Fonts.size.font16,
        fontFamily: Fonts.type.semiBold,
        color: colors.black07,
    },
    viewerHint: {
        marginTop: hp(4),
        color: Colors.grey69,
        fontSize: Fonts.size.font12,
        fontFamily: Fonts.type.medium,
    },
    actionsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'flex-start',
        marginTop: hp(12),
    },

    recentSection: {
        marginTop: hp(2),
        paddingBottom: hp(20),
    },
    todayHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: hp(15),
    },
    todayTitle: {
        fontFamily: Fonts.type.bold,
        fontSize: Fonts.size.font16,
        color: colors.black07,
    },
    seeAllText: {
        fontFamily: Fonts.type.semiBold,
        fontSize: Fonts.size.font12,
        color: Colors.blueTheme,
    },
    activityListCard: {
        backgroundColor: Colors.whiteFF,
        borderRadius: wp(18),
        padding: hp(14),
        marginBottom: hp(12),
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
    },
    activityRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingVertical: hp(12),
    },
    activityLeft: {
        width: wp(40),
        alignItems: 'center',
    },
    activityLeftInner: {
        alignItems: 'center',
        flex: 1,
    },
    activityIconBox: {
        width: wp(36),
        height: wp(36),
        borderRadius: wp(12),
        justifyContent: 'center',
        alignItems: 'center',
    },
    activityConnector: {
        width: 2,
        flex: 1,
        marginTop: hp(4),
        borderRadius: 1,
    },
    activityIcon: {
        width: wp(20),
        height: wp(20),
        resizeMode: 'contain',
    },
    activityInfo: {
        flex: 1,
        paddingLeft: wp(10),
    },
    activityLabel: {
        fontSize: Fonts.size.font14,
        fontFamily: Fonts.type.semiBold,
        color: Colors.black07,
    },
    activitySubtitle: {
        fontSize: Fonts.size.font12,
        color: Colors.grey69,
        marginTop: hp(4),
        lineHeight: Fonts.size.font14,
    },
    activityTime: {
        fontSize: Fonts.size.font12,
        color: Colors.grey69,
        marginLeft: wp(12),
        alignSelf: 'flex-start',
        marginTop: hp(4),
    },
    noActivityText: {
        color: Colors.grey69,
        fontFamily: Fonts.type.regular,
        marginTop: hp(10),
    },
    noActivityBox: {
        alignItems: 'center',
        paddingVertical: hp(20),
        backgroundColor: Colors.whiteFF,
        borderRadius: wp(16),
        marginTop: hp(10),
        elevation: 2,
    },

    emptyContainer: {
        flex: 1,
        backgroundColor: Colors.blue2FF,
        justifyContent: 'center',
        alignItems: 'center',
        padding: hp(20),
    },
    emptyImage: {
        width: hp(120),
        height: hp(120),
        marginBottom: hp(20),
    },
    emptyTitle: {
        fontSize: Fonts.size.font18,
        fontFamily: Fonts.type.bold,
        marginBottom: hp(6),
    },
    emptySubTitle: {
        fontSize: Fonts.size.font12,
        color: Colors.grey69,
        textAlign: 'center',
        marginBottom: hp(20),
    },
    emptyButton: {
        backgroundColor: Colors.blueTheme,
        paddingHorizontal: hp(30),
        borderRadius: wp(10),
        height: hp(40),
        justifyContent: 'center',
    },
    emptyButtonText: {
        color: Colors.whiteFF,
        fontFamily: Fonts.type.semiBold,
        fontSize: Fonts.size.font16,
    },
    overviewItem: {
        width: '48%',
        borderRadius: 18,
        padding: hp(14),
        marginBottom: hp(12),
    },

    overviewIconWrap: {
        width: wp(36),
        height: wp(36),
        borderRadius: wp(18),
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: wp(10),
    },

    overviewItemTitle: {
        fontFamily: Fonts.type.medium,
        fontSize: Fonts.size.font10,
    },

    overviewLine1: {
        marginTop: hp(3),
        fontFamily: Fonts.type.bold,
        fontSize: Fonts.size.font18,
    },

    overviewLine2: {
        marginTop: hp(2),
        fontFamily: Fonts.type.medium,
        fontSize: Fonts.size.font10,
    },
});
