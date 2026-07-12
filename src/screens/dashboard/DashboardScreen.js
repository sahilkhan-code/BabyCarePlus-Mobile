// import React, { useContext, useEffect, useMemo, useState } from 'react';
// import {
//   View,
//   Text,
//   ScrollView,
//   Image,
//   TouchableOpacity,
//   StyleSheet,
//   RefreshControl,
// } from 'react-native';

// import { AuthContext } from '../../context/AuthContext';
// import { useFocusEffect, useNavigation } from '@react-navigation/native';

// import useDashboardData from '../../hooks/useDashboardData';
// import calculateAgeText from '../../utils/calculateAge';
// import { timeAgo } from '../../components/Common/timeAgo';
// import ActionButton from '../../components/Common/ActionButton';
// import StatCard from '../../components/Common/StatCard';
// import images from '../../utils/images';
// import { hp, wp } from '../../components/Common/HeightWidthRation';
// import moment from 'moment';
// import Colors from '../../theme/colors';
// import Fonts from '../../theme/fonts';
// import FeedSheet from '../../components/Common/FeedSheet';
// import SleepTrackerSheet from '../../components/Common/SleepTrackerSheet';
// import useDailyTracker from '../../hooks/useDailyTracker';
// import DiaperSheet from '../../components/Common/DiaperSheet';
// import CaregiverChatSheet from '../../components/Common/CaregiverChatSheet';
// import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
// import DashboardSkeleton from '../../components/Common/DashboardSkeleton';
// import { useAppTheme, useThemedStyles } from '../../context/AppThemeContext';
// import eventBus from '../../utils/eventBus';
// import { canEditChildData } from '../../utils/childPermissions';
// import resolveMediaUri from '../../utils/resolveMediaUri';


// const getActivityIcon = (type) => {
//   switch (type?.toLowerCase()) {
//     case 'feed':
//     case 'feeding': return images['feeding-bottle'];
//     case 'sleep':
//     case 'sleeping': return images.sleeping;
//     case 'diaper': return images.diapers;
//     case 'growth': return images.growth;
//     case 'vaccine': return images.vaccination;
//     case 'reminder': return images.reminder;
//     default: return images.note;
//   }
// };

// const getActivityColor = (type) => {
//   switch (type?.toLowerCase()) {
//     case 'feed':
//     case 'feeding': return '#E3F2FD'; // Blue
//     case 'sleep':
//     case 'sleeping': return '#E8F5E9'; // Green
//     case 'diaper': return '#FFF3E0'; // Orange
//     case 'growth': return '#FFF3E0'; // Orange
//     case 'vaccine': return '#F3E5F5'; // Purple
//     case 'reminder': return '#E1F5FE'; // Light Blue
//     default: return '#F1F5F9'; // Grey
//   }
// };

// const toActorFirstName = (value) => {
//   const raw = String(value || '').trim();
//   if (!raw) return '';
//   const left = raw.includes('@') ? raw.split('@')[0] : raw;
//   const first = left.split(/[.\s_-]+/).filter(Boolean)[0] || left;
//   return first.charAt(0).toUpperCase() + first.slice(1);
// };

// const sanitizeActivityLabel = (label) => {
//   const text = String(label || '').trim();
//   if (!text) return text;
//   return text.replace(/\bby\s+(.+)$/i, (_match, actor) => `by ${toActorFirstName(actor)}`);
// };

// export default function DashboardScreen() {
//   const navigation = useNavigation();
//   const { user, activeChild } = useContext(AuthContext);
//   const { colors } = useAppTheme();
//   const styles = useThemedStyles(createStyles);

//   const tracker = useDailyTracker();
//   const [feedOpen, setFeedOpen] = useState(false);
//   const [sleepOpen, setSleepOpen] = useState(false);
//   const [diaperOpen, setDiaperOpen] = useState(false);
//   const [chatOpen, setChatOpen] = useState(false);

//   const age = calculateAgeText(activeChild?.dateOfBirth);
//   const dashboard = useDashboardData(activeChild?.id);
//   const { refetch } = dashboard;
//   const childName = activeChild?.name || 'Baby';
//   const canEditCurrentChild = canEditChildData(activeChild);

//   const babyStatus = useMemo(() => {
//     const today = dashboard?.today || {};
//     const last = dashboard?.last || {};
//     const now = Date.now();
//     const hoursSince = (date) => (date ? (now - new Date(date).getTime()) / (1000 * 60 * 60) : null);
//     const formatLastActivity = (date) => {
//       if (!date) return 'not logged yet';
//       return `${moment(date).format('hh:mm A')} (${moment(date).fromNow()})`;
//     };

//     const lastFeedHrs = hoursSince(last.feedAt);
//     const lastSleepHrs = hoursSince(last.sleepAt);
//     const lastDiaperHrs = hoursSince(last.diaperAt);

//     if ((today.feeds ?? 0) === 0 && (today.sleepMin ?? 0) === 0 && (today.diapers ?? 0) === 0) {
//       return 'No activity logged yet today.';
//     }

//     if (lastFeedHrs != null && lastFeedHrs >= 5) {
//       return `${childName} may be hungry. Last feed was at ${formatLastActivity(last.feedAt)}.`;
//     }
//     if (lastDiaperHrs != null && lastDiaperHrs >= 5) {
//       return `Diaper may be due. Last diaper: ${formatLastActivity(last.diaperAt)}.`;
//     }
//     if (lastSleepHrs != null && lastSleepHrs >= 6) {
//       return `Sleep may be due. Last sleep: ${formatLastActivity(last.sleepAt)}.`;
//     }

//     return `${childName} is doing great today. All routines normal.`;
//   }, [dashboard?.today, dashboard?.last, childName]);

//   const dailySummary = useMemo(() => {
//     const today = dashboard?.today || {};
//     const avg = dashboard?.avg7Days || {};
//     const feeds = today.feeds ?? 0;
//     const sleepHours = Math.round(((today.sleepMin ?? 0) / 60) * 10) / 10;
//     const diapers = today.diapers ?? 0;

//     if (feeds === 0 && (today.sleepMin ?? 0) === 0 && diapers === 0) {
//       return 'Nothing logged yet today. Start tracking to see insights.';
//     }

//     const compare = (value, avgValue) => {
//       if (avgValue == null || avgValue === 0) return 'normal';
//       const diff = (value - avgValue) / avgValue;
//       if (diff <= -0.2) return 'low';
//       if (diff >= 0.2) return 'high';
//       return 'normal';
//     };

//     const feedCompare = compare(feeds, avg.feeds);
//     const sleepCompare = compare(today.sleepMin ?? 0, avg.sleepMin);
//     const diaperCompare = compare(diapers, avg.diapers);

//     if (sleepHours >= 18) {
//       return `Sleep looks unusually high today. Please double-check.`;
//     }

//     if (sleepCompare === 'low' && feedCompare === 'normal') {
//       return `Sleep slightly lower than usual today but feeding looks fine.`;
//     }

//     if (feedCompare === 'low') {
//       return `Today baby had ${feeds} feeds and slept ${sleepHours} hours. Feeding is a bit low.`;
//     }

//     if (diaperCompare === 'low') {
//       return `Diapers logged are slightly lower than usual today.`;
//     }

//     return `Today baby had ${feeds} feeds and slept ${sleepHours} hours. Everything looks normal`;
//   }, [dashboard?.today, dashboard?.avg7Days]);

//   const safeRecentActivity = useMemo(() => {
//     const rows = Array.isArray(dashboard?.recentActivity) ? dashboard.recentActivity : [];
//     return rows.map((item) => ({
//       ...item,
//       label: sanitizeActivityLabel(item?.label),
//     }));
//   }, [dashboard?.recentActivity]);

//   useFocusEffect(
//     React.useCallback(() => {
//       refetch();
//     }, [refetch])
//   );

//   useEffect(() => {
//     const onChildSync = (payload) => {
//       const eventChildId = Number(payload?.childId);
//       if (!activeChild?.id || eventChildId !== Number(activeChild.id)) return;
//       refetch();
//     };

//     eventBus.on('CHILD_SYNC', onChildSync);
//     return () => eventBus.off('CHILD_SYNC', onChildSync);
//   }, [activeChild?.id, refetch]);

//   if (dashboard.loading) {
//     return <DashboardSkeleton />;
//   }

//   if (!activeChild) {
//     return (
//       <View style={styles.emptyContainer}>
//         <Image
//           source={images.babyProfile}
//           resizeMode="contain"
//           style={styles.emptyImage}
//         />

//         <Text style={styles.emptyTitle}>No child selected</Text>

//         <Text style={styles.emptySubTitle}>
//           Please add or select a child to view the dashboard.
//         </Text>

//         <TouchableOpacity
//           onPress={() => navigation.navigate('Profile')}
//           style={styles.emptyButton}
//         >
//           <Text style={styles.emptyButtonText}>
//             Add / Select Child
//           </Text>
//         </TouchableOpacity>
//       </View>
//     );
//   }

//   return (

//     <ScrollView
//       style={styles.container}
//       contentContainerStyle={styles.contentContainer}
//       showsVerticalScrollIndicator={false}
//       refreshControl={
//         <RefreshControl
//           refreshing={dashboard.loading}
//           onRefresh={refetch}
//           colors={[colors.blueTheme]}
//         />
//       }
//     >

//       {/* GREETING */}
//       <View style={styles.greetingRow}>
//         <View style={styles.greetingContainer}>
//           <Text style={styles.greetingText}>
//             Hello, {user?.name}
//           </Text>
//           <Text style={styles.greetingSubText}>
//             Here's what's happening today.
//           </Text>
//         </View>
//         <TouchableOpacity
//           style={styles.chatBtn}
//           onPress={() => setChatOpen(true)}
//         >
//           <Icon name="message-text-outline" size={22} color={colors.blueTheme} />
//         </TouchableOpacity>
//       </View>

//       <View style={styles.profileSection}>

//         {/* BIG PHOTO */}
//         <View style={styles.profileImgOuter}>
//           <Image
//             source={
//               activeChild?.profilePic
//                 ? { uri: resolveMediaUri(activeChild.profilePic) }
//                 : images.babyProfile
//             }
//             style={styles.profileImg}
//           />
//         </View>

//         {/* CARD */}
//         <View style={styles.profileCardNew}>
//           <View style={styles.cardCurveCut} />

//           {/* name */}
//           <Text style={styles.profileName}>{activeChild.name}</Text>

//           {/* row */}
//           <View style={styles.infoRow}>

//             <View style={styles.infoBox}>
//               <Text style={styles.infoLabel}>Age</Text>
//               <Text style={styles.infoValue}>{age}</Text>
//             </View>

//             <View style={styles.infoDivider} />

//             <View style={styles.infoBox}>
//               <Text style={styles.infoLabel}>Gender</Text>
//               <Text style={styles.infoValue}>{activeChild.gender}</Text>
//             </View>

//           </View>

//           {/* status */}
//           <View style={styles.statusRow}>
//             <Text style={styles.statusText}>{babyStatus}</Text>
//           </View>

//         </View>

//       </View>



//       {/* DAILY SUMMARY */}
//       <View style={styles.summaryCard}>
//         <View style={styles.summaryGlow} />
//         <View style={styles.summaryOrb} />
//         <View style={styles.summaryHeader}>
//           <View style={styles.summaryIconWrap}>
//             <Image source={images['happy-face']} style={styles.summaryHeaderIcon} />
//           </View>
//           <View style={styles.summaryHeaderText}>
//             <Text style={styles.summaryTitle}>Daily Summary</Text>
//             <Text style={styles.summarySubTitle}>A quick look at today</Text>
//           </View>
//         </View>
//         <Text style={styles.summaryText}>{dailySummary}</Text>
//       </View>

//       <View style={styles.streakCard}>
//         <Text style={styles.streakTitle}>Consistency</Text>
//         <Text style={styles.streakValue}>
//           {dashboard?.streak?.current ?? 0}-day streak
//         </Text>
//         <Text style={styles.streakMeta}>
//           Best: {dashboard?.streak?.best ?? 0} days
//         </Text>
//         <View style={styles.achievementWrap}>
//           {(dashboard?.achievements || []).slice(0, 4).map((item) => (
//             <View
//               key={item.id}
//               style={[styles.achievementChip, item.unlocked ? styles.achievementChipUnlocked : null]}
//             >
//               <Text style={[styles.achievementText, item.unlocked ? styles.achievementTextUnlocked : null]}>
//                 {item.title}
//               </Text>
//             </View>
//           ))}
//         </View>
//       </View>

//       {/* TODAY QUICK STATS */}
//       <View style={styles.quickStatsCard}>
//         <View style={styles.quickStatItem}>
//           <View style={[styles.quickStatIconWrap, { backgroundColor: '#E3F2FD' }]}>
//             <Image source={images['feeding-bottle']} style={styles.quickStatIcon} />
//           </View>
//           <Text style={styles.quickStatLabel}>Feeds</Text>
//           <Text style={styles.quickStatValue}>{dashboard?.today?.feeds ?? 0}</Text>
//         </View>
//         {/* <View style={styles.quickStatDivider} /> */}
//         <View style={styles.quickStatItem}>
//           <View style={[styles.quickStatIconWrap, { backgroundColor: '#E8F5E9' }]}>
//             <Image source={images.sleeping} style={styles.quickStatIcon} />
//           </View>
//           <Text style={styles.quickStatLabel}>Sleep</Text>
//           <Text style={styles.quickStatValue}>
//             {dashboard?.today?.sleepMin
//               ? `${Math.round((dashboard.today.sleepMin / 60) * 10) / 10}h`
//               : '0h'}
//           </Text>
//         </View>
//         {/* <View style={styles.quickStatDivider} /> */}
//         <View style={styles.quickStatItem}>
//           <View style={[styles.quickStatIconWrap, { backgroundColor: '#FFF3E0' }]}>
//             <Image source={images.diapers} style={styles.quickStatIcon} />
//           </View>
//           <Text style={styles.quickStatLabel}>Diapers</Text>
//           <Text style={styles.quickStatValue}>{dashboard?.today?.diapers ?? 0}</Text>
//         </View>
//       </View>

//       {/* STATS */}
//       <View style={styles.statsRow}>
//         <StatCard
//           title="Next Vaccine"
//           value={
//             dashboard.nextVaccine &&
//             timeAgo(dashboard.nextVaccine.dueDate, 'future')
//           }
//           name={dashboard?.nextVaccine?.name}
//         />

//         <StatCard
//           title="Last Growth"
//           value={
//             dashboard.lastGrowth &&
//             moment(dashboard.lastGrowth.recordedAt).format('DD-MMM-YY')
//           }
//           name={dashboard?.lastGrowth?.weight}
//         />

//         <StatCard
//           title="Reminders"
//           value={`${dashboard.remindersCount}`}
//         />
//       </View>

//       {/* QUICK ACTIONS */}
//       <View style={styles.actionsContainer}>
//         <Text style={styles.actionsTitle}>Quick Actions</Text>
//         {!canEditCurrentChild ? (
//           <Text style={styles.viewerHint}>Viewer mode: read-only child data</Text>
//         ) : null}

//         <View style={styles.actionsGrid}>
//           {canEditCurrentChild ? (
//             <>
//               <ActionButton
//                 title="Feed"
//                 icon={images['feeding-bottle']}
//                 onPress={() => setFeedOpen(true)}
//                 backgroundColor="#E3F2FD"
//                 style={{ width: '31%', marginBottom: hp(12) }}
//               />

//               <ActionButton
//                 title="Sleep"
//                 icon={images.sleeping}
//                 onPress={() => setSleepOpen(true)}
//                 backgroundColor="#E8F5E9"
//                 style={{ width: '31%', marginBottom: hp(12) }}
//               />

//               <ActionButton
//                 title="Diaper"
//                 icon={images.diapers}
//                 onPress={() => setDiaperOpen(true)}
//                 backgroundColor="#FFF3E0"
//                 style={{ width: '31%', marginBottom: hp(12) }}
//               />
//             </>
//           ) : null}

//           <ActionButton
//             title="Vaccines"
//             icon={images.vaccination}
//             onPress={() => navigation.navigate('Vaccines')}
//             backgroundColor="#F3E5F5"
//             style={{ width: '31%', marginBottom: hp(12) }}
//           />

//           <ActionButton
//             title="Growth"
//             icon={images.growth}
//             onPress={() => navigation.navigate('Growth')}
//             backgroundColor="#FFF3E0"
//             style={{ width: '31%', marginBottom: hp(12) }}
//           />

//           <ActionButton
//             title="History"
//             icon={images.note}
//             onPress={() => navigation.navigate('HistoryScreen')}
//             backgroundColor="#E0F7FA"
//             style={{ width: '31%', marginBottom: hp(12) }}
//           />
//           <ActionButton
//             title="Baby Week"
//             icon={images['happy-face']}
//             onPress={() => navigation.navigate('BabyWeekScreen')}
//             backgroundColor="#E0F7FA"
//             style={{ width: '31%', marginBottom: hp(12) }}
//           />

//         </View>
//       </View>

//       {/* RECENT ACTIVITY */}
//       <View style={styles.recentSection}>
//         <View style={styles.todayHeader}>
//           <Text style={styles.todayTitle}>Recent Activity</Text>
//           <TouchableOpacity onPress={() => navigation.navigate('HistoryScreen')}>
//             <Text style={styles.seeAllText}>See All</Text>
//           </TouchableOpacity>
//         </View>

//         {!safeRecentActivity.length ? (
//           <View style={styles.noActivityBox}>
//             <Text style={styles.noActivityText}>No recent activities logged</Text>
//           </View>
//         ) : (
//           safeRecentActivity.slice(0, 5).map((item, index) => {
//             const type = item.type?.toLowerCase() || 'note';
//             const icon = getActivityIcon(type);
//             const bgColor = getActivityColor(type);

//             return (
//               <View key={index} style={styles.activityCard}>
//                 <View style={[styles.activityIconBox, { backgroundColor: bgColor }]}>
//                   <Image source={icon} style={styles.activityIcon} />
//                 </View>
//                 <View style={styles.activityInfo}>
//                   <Text style={styles.activityLabel}>{item.label}</Text>
//                   <Text style={styles.activityTime}>{timeAgo(item.date, 'past')}</Text>
//                 </View>
//               </View>
//             );
//           })
//         )}
//       </View>
//       {canEditCurrentChild ? (
//         <>
//           <FeedSheet
//             visible={feedOpen}
//             onClose={() => setFeedOpen(false)}
//             onSave={() => {
//               refetch();
//             }}
//           />

//           <SleepTrackerSheet
//             visible={sleepOpen}
//             sleeping={tracker.sleeps.some(s => !s.end)}
//             onStart={() => {
//               tracker.startSleep();
//               refetch();
//             }}
//             onStop={() => {
//               tracker.stopSleep();
//               refetch();
//             }}
//             onClose={() => setSleepOpen(false)}
//           />
//           <DiaperSheet
//             visible={diaperOpen}
//             onClose={() => setDiaperOpen(false)}
//             onSave={() => {
//               refetch();
//             }}
//           />
//         </>
//       ) : null}

//       <CaregiverChatSheet
//         visible={chatOpen}
//         onClose={() => setChatOpen(false)}
//       />

//     </ScrollView>
//   );
// }

// /* ================= STYLES ================= */

// const createStyles = (colors) => StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: Colors.backgroundF5F7,
//   },

//   contentContainer: {
//     padding: hp(16),
//   },

//   greetingRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'flex-start',
//     marginBottom: hp(12),
//   },

//   greetingContainer: {
//     flex: 1,
//   },

//   chatBtn: {
//     width: hp(40),
//     height: hp(40),
//     borderRadius: hp(20),
//     backgroundColor: Colors.blue2FF || '#EFF6FF',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginLeft: wp(8),
//   },

//   greetingText: {
//     fontFamily: Fonts.type.semiBold,
//     fontSize: Fonts.size.font24,
//     color: Colors.black07,
//   },

//   greetingSubText: {
//     color: Colors.grey69,
//     marginVertical: hp(5),
//   },

//   childCard: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     height: hp(100),
//     padding: hp(5),
//     marginBottom: hp(18),
//     backgroundColor: Colors.whiteFF,
//     borderRadius: wp(15),
//     elevation: 4,
//   },

//   childImage: {
//     width: wp(90),
//     height: hp(73),
//     marginLeft: hp(20),
//     borderRadius: wp(50),
//   },

//   childInfo: {
//     width: wp(210),
//     height: hp(100),
//     padding: hp(10),
//     paddingLeft: wp(20),
//     justifyContent: 'center',
//   },

//   childName: {
//     fontSize: Fonts.size.font18,
//     fontFamily: Fonts.type.semiBold,
//   },

//   childMeta: {
//     fontSize: Fonts.size.font12,
//     fontFamily: Fonts.type.regular,
//   },

//   statsRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     marginBottom: hp(16),
//   },

//   todayCard: {
//     backgroundColor: Colors.whiteFF,
//     borderRadius: wp(16),
//     padding: hp(16),
//     marginBottom: hp(20),
//     elevation: 4,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.1,
//     shadowRadius: 4,
//   },

//   todayHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginBottom: hp(15),
//   },

//   todayTitle: {
//     fontFamily: Fonts.type.bold,
//     fontSize: Fonts.size.font16,
//     color: Colors.black07,
//   },
//   streakCard: {
//     backgroundColor: '#EEF6FF',
//     borderRadius: 16,
//     padding: hp(14),
//     marginBottom: hp(14),
//     borderWidth: 1,
//     borderColor: '#DCEBFF',
//   },
//   streakTitle: {
//     fontSize: Fonts.size.font14,
//     color: Colors.blueTheme,
//     fontFamily: Fonts.type.semiBold,
//   },
//   streakValue: {
//     marginTop: hp(6),
//     fontSize: Fonts.size.font20,
//     color: Colors.black34,
//     fontFamily: Fonts.type.bold,
//   },
//   streakMeta: {
//     marginTop: hp(2),
//     color: Colors.grey71,
//     fontSize: Fonts.size.font12,
//   },
//   achievementWrap: {
//     marginTop: hp(10),
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//   },
//   achievementChip: {
//     borderWidth: 1,
//     borderColor: '#CFD8E3',
//     borderRadius: 16,
//     paddingHorizontal: wp(10),
//     paddingVertical: hp(5),
//     backgroundColor: '#F7FAFC',
//     marginRight: wp(6),
//     marginBottom: hp(6),
//   },
//   achievementChipUnlocked: {
//     borderColor: '#7BC96F',
//     backgroundColor: '#EAF8E8',
//   },
//   achievementText: {
//     color: '#475569',
//     fontSize: Fonts.size.font10,
//   },
//   achievementTextUnlocked: {
//     color: '#2E7D32',
//     fontFamily: Fonts.type.semiBold,
//   },

//   seeAllText: {
//     fontFamily: Fonts.type.semiBold,
//     fontSize: Fonts.size.font12,
//     color: Colors.blueTheme,
//   },

//   summaryRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     paddingHorizontal: wp(10),
//   },

//   summaryItem: {
//     alignItems: 'center',
//   },

//   iconContainer: {
//     width: wp(60),
//     height: wp(60),
//     borderRadius: wp(50),
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginBottom: hp(8),
//   },

//   summaryIcon: {
//     width: wp(30),
//     height: wp(30),
//     resizeMode: 'contain',
//   },

//   summaryValue: {
//     fontFamily: Fonts.type.bold,
//     fontSize: Fonts.size.font14,
//     color: Colors.black07,
//     marginBottom: hp(2),
//   },

//   summaryLabel: {
//     fontFamily: Fonts.type.regular,
//     fontSize: Fonts.size.font12,
//     color: Colors.grey69,
//   },

//   actionsContainer: {
//     backgroundColor: Colors.whiteFF,
//     borderRadius: wp(16),
//     padding: hp(16),
//     elevation: 4,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.1,
//     shadowRadius: 4,
//   },

//   actionsTitle: {
//     fontSize: Fonts.size.font16,
//     marginTop: hp(5),
//     fontFamily: Fonts.type.semiBold,
//   },
//   viewerHint: {
//     marginTop: hp(4),
//     color: Colors.grey69,
//     fontSize: Fonts.size.font12,
//     fontFamily: Fonts.type.medium,
//   },

//   actionsGrid: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     // justifyContent: 'space-between',
//     marginTop: hp(10),
//   },

//   recentHeader: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     marginTop: hp(20),
//   },

//   recentTitle: {
//     fontSize: Fonts.size.font16,
//     fontFamily: Fonts.type.semiBold,
//     marginRight: hp(5),
//   },

//   recentDivider: {
//     height: hp(1),
//     backgroundColor: Colors.greyD5,
//     flex: 1,
//   },

//   noActivityText: {
//     color: Colors.grey69,
//     fontFamily: Fonts.type.regular,
//     marginTop: hp(10),
//   },

//   activityItem: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     backgroundColor: Colors.whiteFF,
//     borderRadius: wp(10),
//     elevation: 4,
//     paddingHorizontal: hp(10),
//     height: hp(40),
//     marginTop: hp(10),
//   },

//   activityLabel: {
//     fontSize: Fonts.size.font14,
//     color: Colors.black34,
//   },

//   activityTime: {
//     fontSize: Fonts.size.font10,
//     color: Colors.grey69,
//   },

//   recentSection: {
//     marginTop: hp(25),
//     paddingBottom: hp(20),
//   },

//   activityCard: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: Colors.whiteFF,
//     borderRadius: wp(16),
//     padding: hp(12),
//     marginBottom: hp(12),
//     elevation: 3,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.1,
//     shadowRadius: 3,
//   },

//   activityIconBox: {
//     width: wp(44),
//     height: wp(44),
//     borderRadius: wp(12),
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginRight: wp(12),
//   },

//   activityIcon: {
//     width: wp(24),
//     height: wp(24),
//     resizeMode: 'contain',
//   },

//   activityInfo: {
//     flex: 1,
//   },

//   noActivityBox: {
//     alignItems: 'center',
//     paddingVertical: hp(20),
//     backgroundColor: Colors.whiteFF,
//     borderRadius: wp(16),
//     marginTop: hp(10),
//     elevation: 2,
//   },

//   emptyContainer: {
//     flex: 1,
//     backgroundColor: Colors.blue2FF,
//     justifyContent: 'center',
//     alignItems: 'center',
//     padding: hp(20),
//   },

//   emptyImage: {
//     width: hp(120),
//     height: hp(120),
//     marginBottom: hp(20),
//   },

//   emptyTitle: {
//     fontSize: Fonts.size.font18,
//     fontFamily: Fonts.type.bold,
//     marginBottom: hp(6),
//   },

//   emptySubTitle: {
//     fontSize: Fonts.size.font12,
//     color: Colors.grey69,
//     textAlign: 'center',
//     marginBottom: hp(20),
//   },

//   emptyButton: {
//     backgroundColor: Colors.blueTheme,
//     paddingHorizontal: hp(30),
//     borderRadius: wp(10),
//     height: hp(40),
//     justifyContent: 'center',
//   },

//   emptyButtonText: {
//     color: Colors.whiteFF,
//     fontFamily: Fonts.type.semiBold,
//     fontSize: Fonts.size.font16,
//   },
//   /* ===== SECTION ===== */
//   profileSection: {
//     marginTop: hp(20),
//     marginBottom: hp(25),
//     alignItems: "center",
//   },

//   /* ===== BIG IMAGE ===== */
//   profileImgOuter: {
//     position: "absolute",
//     top: -wp(30),
//     width: wp(170),
//     height: wp(170),
//     borderRadius: 100,
//     backgroundColor: "#fff",
//     justifyContent: "center",
//     alignItems: "center",

//     elevation: 4,
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 6 },
//     shadowOpacity: 0.2,
//     shadowRadius: 12,
//     // borderWidth: 0.05,
//     zIndex: 999,
//     borderColor: Colors.backgroundF5F7,
//     borderWidth: 7,
//   },

//   profileImg: {
//     width: '100%',
//     height: '100%',
//     borderRadius: 100,
//     resizeMode: 'contain',
//   },

//   /* ===== CARD ===== */
//   profileCardNew: {
//     backgroundColor: "#fff",
//     borderRadius: 28,
//     paddingTop: hp(60),
//     paddingBottom: hp(22),
//     paddingHorizontal: wp(22),
//     marginTop: hp(60),
//     overflow: "hidden",

//     elevation: 4,
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 3 },
//     shadowOpacity: 0.1,
//     shadowRadius: 10,
//     borderWidth: 0.1,
//     width: '100%',
//   },

//   /* ===== NAME ===== */
//   profileName: {
//     textAlign: "center",
//     fontSize: Fonts.size.font20,
//     fontFamily: Fonts.type.bold,
//     marginBottom: hp(7),
//     color: colors.black07,
//   },

//   /* ===== INFO ROW ===== */
//   infoRow: {
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "space-between",
//     marginBottom: hp(7),
//   },

//   infoBox: {
//     flex: 1,
//     alignItems: "center",
//   },

//   infoDivider: {
//     width: 1,
//     height: hp(30),
//     backgroundColor: "#eee",
//   },

//   infoLabel: {
//     fontSize: Fonts.size.font12,
//     color: "#888",
//   },

//   infoValue: {
//     fontSize: Fonts.size.font16,
//     fontFamily: Fonts.type.bold,
//     marginTop: hp(4),
//     color: "#111",
//   },

//   /* ===== EXTRA TEXT ===== */
//   extraRow: {
//     marginTop: hp(4),
//     alignItems: "center",
//   },

//   extraText: {
//     fontSize: Fonts.size.font13,
//     color: colors.blueTheme,
//     fontFamily: Fonts.type.semiBold,
//   },

//   statusRow: {
//     marginTop: hp(8),
//     alignItems: 'center',
//     paddingHorizontal: wp(8),
//   },

//   statusText: {
//     fontSize: Fonts.size.font13,
//     color: Colors.blueTheme,
//     fontFamily: Fonts.type.medium,
//     textAlign: 'center',
//   },

//   summaryCard: {
//     backgroundColor: '#F4F7FF',
//     borderRadius: wp(16),
//     padding: hp(16),
//     marginBottom: hp(14),
//     elevation: 3,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.08,
//     shadowRadius: 3,
//     borderWidth: 1,
//     borderColor: '#D8E4FF',
//     overflow: 'hidden',
//     position: 'relative',
//   },

//   summaryGlow: {
//     position: 'absolute',
//     right: -wp(30),
//     top: -wp(30),
//     width: wp(140),
//     height: wp(140),
//     borderRadius: wp(70),
//     backgroundColor: '#B7CCFF',
//     opacity: 0.25,
//   },

//   summaryOrb: {
//     position: 'absolute',
//     left: -wp(20),
//     bottom: -wp(20),
//     width: wp(90),
//     height: wp(90),
//     borderRadius: wp(45),
//     backgroundColor: '#FFE9C8',
//     opacity: 0.35,
//   },

//   summaryHeader: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     marginBottom: hp(10),
//   },

//   summaryIconWrap: {
//     width: wp(44),
//     height: wp(44),
//     borderRadius: wp(14),
//     backgroundColor: '#5B8CFF',
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginRight: wp(10),
//   },

//   summaryHeaderIcon: {
//     width: wp(24),
//     height: wp(24),
//     resizeMode: 'contain',
//   },

//   summaryHeaderText: {
//     flex: 1,
//   },

//   summaryTitle: {
//     fontFamily: Fonts.type.semiBold,
//     fontSize: Fonts.size.font16,
//     color: '#1B2B54',
//   },

//   summarySubTitle: {
//     fontFamily: Fonts.type.regular,
//     fontSize: Fonts.size.font12,
//     color: '#5E6C8A',
//     marginTop: hp(2),
//   },

//   summaryText: {
//     fontFamily: Fonts.type.regular,
//     fontSize: Fonts.size.font13,
//     color: '#2E3A59',
//   },

//   quickStatsCard: {
//     flexDirection: 'row',
//     backgroundColor: Colors.whiteFF,
//     borderRadius: wp(16),
//     paddingVertical: hp(12),
//     paddingHorizontal: wp(14),
//     marginBottom: hp(18),
//     elevation: 3,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.08,
//     shadowRadius: 3,
//   },

//   quickStatItem: {
//     flex: 1,
//     alignItems: 'center',
//   },

//   quickStatIconWrap: {
//     width: wp(60),
//     height: wp(60),
//     borderRadius: wp(100),
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginBottom: hp(6),
//   },

//   quickStatIcon: {
//     width: wp(30),
//     height: wp(30),
//     resizeMode: 'contain',
//   },

//   quickStatLabel: {
//     fontFamily: Fonts.type.regular,
//     fontSize: Fonts.size.font12,
//     color: Colors.grey69,
//     marginBottom: hp(4),
//   },

//   quickStatValue: {
//     fontFamily: Fonts.type.bold,
//     fontSize: Fonts.size.font16,
//     color: Colors.black07,
//   },

//   quickStatDivider: {
//     width: 1,
//     backgroundColor: Colors.greyD5,
//     marginHorizontal: wp(6),
//   },
// });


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
import Colors from '../../theme/colors';
import Fonts from '../../theme/fonts';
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
  const match = text.match(/^(.*?)\s+by\s+(.+)$/i);
  if (!match) return { main: text, actor: null };
  return { main: match[1].trim(), actor: toActorFirstName(match[2]) };
};

const formatSleepDuration = (sleepMin) => {
  if (!sleepMin) return null;
  const hrs = Math.floor(sleepMin / 60);
  const mins = sleepMin % 60;
  if (hrs && mins) return `${hrs}h ${mins}m`;
  if (hrs) return `${hrs}h`;
  return `${mins}m`;
};

export default function DashboardScreen() {
  const navigation = useNavigation();
  const { user, activeChild } = useContext(AuthContext);
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  const tracker = useDailyTracker();
  const [feedOpen, setFeedOpen] = useState(false);
  const [sleepOpen, setSleepOpen] = useState(false);
  const [diaperOpen, setDiaperOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  const age = calculateAgeText(activeChild?.dateOfBirth);
  const dashboard = useDashboardData(activeChild?.id);
  const { refetch } = dashboard;
  const canEditCurrentChild = canEditChildData(activeChild);
  const genderLabel = GENDER_LABELS[activeChild?.gender] || activeChild?.gender;

  const safeRecentActivity = useMemo(() => {
    const rows = Array.isArray(dashboard?.recentActivity) ? dashboard.recentActivity : [];
    return rows.map((item) => ({
      ...item,
      ...parseActivityLabel(item?.label),
    }));
  }, [dashboard?.recentActivity]);

  const overviewItems = useMemo(() => {
    const last = dashboard?.last || {};
    const today = dashboard?.today || {};
    const growth = dashboard?.lastGrowth;
    const sleepToday = formatSleepDuration(today.sleepMin);

    return [
      {
        key: 'feeding',
        title: 'Feeding',
        icon: images['feeding-bottle'],
        bgColor: '#E3F2FD',
        line1: last.feedAt ? timeAgo(last.feedAt, 'past') : 'Not logged',
        line2: last.feedType || (today.feeds ? `${today.feeds} today` : 'No feeds yet'),
        onPress: canEditCurrentChild ? () => setFeedOpen(true) : null,
      },
      {
        key: 'sleep',
        title: 'Sleep',
        icon: images.sleeping,
        bgColor: '#EDE7F6',
        line1: last.sleepAt ? timeAgo(last.sleepAt, 'past') : 'Not logged',
        line2: sleepToday || 'No sleep yet',
        onPress: canEditCurrentChild ? () => setSleepOpen(true) : null,
      },
      {
        key: 'diaper',
        title: 'Diaper',
        icon: images.diapers,
        bgColor: '#E8F5E9',
        line1: last.diaperAt ? timeAgo(last.diaperAt, 'past') : 'Not logged',
        line2: last.diaperType || (today.diapers ? `${today.diapers} today` : 'None yet'),
        onPress: canEditCurrentChild ? () => setDiaperOpen(true) : null,
      },
      {
        key: 'growth',
        title: 'Growth',
        icon: images.growth,
        bgColor: '#FFF3E0',
        line1: growth?.recordedAt ? moment(growth.recordedAt).fromNow() : 'Not logged',
        line2: growth ? `${growth.weight} kg | ${growth.height} cm` : 'No records yet',
        onPress: () => navigation.navigate('Growth'),
      },
    ];
  }, [dashboard?.last, dashboard?.today, dashboard?.lastGrowth, canEditCurrentChild, navigation]);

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
    return () => eventBus.off('CHILD_SYNC', onChildSync);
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
            activeChild?.profilePic
              ? { uri: resolveMediaUri(activeChild.profilePic) }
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
                style={styles.overviewItem}
                {...(item.onPress ? { onPress: item.onPress, activeOpacity: 0.7 } : {})}
              >
                <View style={[styles.overviewIconWrap, { backgroundColor: item.bgColor }]}>
                  <Image source={item.icon} style={styles.overviewIcon} />
                </View>
                <View>
                  <Text style={styles.overviewItemTitle}>{item.title}</Text>
                  <Text style={styles.overviewLine1}>{item.line1}</Text>
                  <Text style={styles.overviewLine2}>{item.line2}</Text>
                </View>
              </Wrapper>
            );
          })}
        </View>
      </View>

      {/* NEXT MEDICINE / NEXT VACCINE */}
      <View style={styles.medRow}>
        <View style={styles.medCard}>
          <View style={[styles.medIconWrap, { backgroundColor: '#FFF3E0' }]}>
            <Icon name="pill" size={20} color="#F59E0B" />
          </View>
          <Text style={styles.medLabel}>Next Medicine</Text>
          {nextMedicine ? (
            <>
              <Text style={styles.medValue}>{nextMedicine.name}</Text>
              <Text style={styles.medSub}>{nextMedicine.scheduleText}</Text>
            </>
          ) : (
            <Text style={styles.medEmpty}>None scheduled</Text>
          )}
        </View>

        <View style={styles.medCard}>
          <View style={[styles.medIconWrap, { backgroundColor: '#E3F2FD' }]}>
            <Image source={images.vaccination} style={styles.medIconImg} />
          </View>
          <Text style={styles.medLabel}>Next Vaccine</Text>
          {nextVaccine ? (
            <>
              <Text style={styles.medValue}>{nextVaccine.name}</Text>
              <Text style={styles.medSub}>{timeAgo(nextVaccine.dueDate, 'future')}</Text>
            </>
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

          <ActionButton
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
          />
          <ActionButton
            title="History"
            icon={images.note}
            onPress={() => navigation.navigate('HistoryScreen')}
            backgroundColor="#E0F7FA"
            style={{ width: '31%', marginBottom: hp(12) }}
          />
          <ActionButton
            title="Baby Week"
            icon={images['happy-face']}
            onPress={() => navigation.navigate('BabyWeekScreen')}
            backgroundColor="#E0F7FA"
            style={{ width: '31%', marginBottom: hp(12) }}
          />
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
          safeRecentActivity.slice(0, 5).map((item, index) => {
            const type = item.type?.toLowerCase() || 'note';
            const icon = getActivityIcon(type);
            const bgColor = getActivityColor(type);

            return (
              <View key={index} style={styles.activityCard}>
                <View style={[styles.activityIconBox, { backgroundColor: bgColor }]}>
                  <Image source={icon} style={styles.activityIcon} />
                </View>
                <View style={styles.activityInfo}>
                  <Text style={styles.activityLabel}>{item.main}</Text>
                  {item.actor ? (
                    <Text style={styles.activityActor}>By {item.actor}</Text>
                  ) : null}
                </View>
                <Text style={styles.activityTime}>{timeAgo(item.date, 'past')}</Text>
              </View>
            );
          })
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
    borderWidth:1,
    backgroundColor:Colors.whiteFF,
    borderColor:Colors.greyD5,
    borderRadius:wp(16),
    padding:hp(12),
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
    paddingTop:hp(16),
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
overviewItem: {
    width: '48%',
    backgroundColor: 'white',
    borderRadius: 18,
    padding: hp(14),
    marginBottom: hp(12),
    borderWidth: 1.5,
    borderColor: '#EEF2F7',
    flexDirection: 'row',
    alignItems: 'center',
},
  overviewIconWrap: {
    width: wp(44),
    height: wp(44),
    borderRadius: wp(14),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: wp(10),
  },
  overviewIcon: {
    width: wp(22),
    height: wp(22),
    resizeMode: 'contain',
  },
  overviewItemTitle: {
    fontFamily: Fonts.type.semiBold,
    fontSize: Fonts.size.font13,
    color: colors.black07,
  },
  overviewLine1: {
    fontFamily: Fonts.type.regular,
    fontSize: Fonts.size.font11,
    color: Colors.grey69,
    marginTop: hp(1),
  },
  overviewLine2: {
    fontFamily: Fonts.type.regular,
    fontSize: Fonts.size.font11,
    color: Colors.grey69,
  },

  medRow: {
    flexDirection: 'row',
    marginBottom: hp(16),
  },
  medCard: {
    flex: 1,
    backgroundColor: Colors.whiteFF,
    borderRadius: wp(16),
    padding: hp(14),
    marginRight: wp(12),
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
  },
  medIconWrap: {
    width: wp(36),
    height: wp(36),
    borderRadius: wp(12),
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: hp(10),
  },
  medIconImg: {
    width: wp(18),
    height: wp(18),
    resizeMode: 'contain',
  },
  medLabel: {
    fontFamily: Fonts.type.regular,
    fontSize: Fonts.size.font11,
    color: Colors.grey69,
    marginBottom: hp(4),
  },
  medValue: {
    fontFamily: Fonts.type.semiBold,
    fontSize: Fonts.size.font14,
    color: colors.black07,
  },
  medSub: {
    fontFamily: Fonts.type.regular,
    fontSize: Fonts.size.font11,
    color: Colors.grey69,
    marginTop: hp(2),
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
    justifyContent: 'space-between',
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
  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.whiteFF,
    borderRadius: wp(16),
    padding: hp(12),
    marginBottom: hp(12),
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  activityIconBox: {
    width: wp(44),
    height: wp(44),
    borderRadius: wp(12),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: wp(12),
  },
  activityIcon: {
    width: wp(24),
    height: wp(24),
    resizeMode: 'contain',
  },
  activityInfo: {
    flex: 1,
  },
  activityLabel: {
    fontSize: Fonts.size.font14,
    fontFamily: Fonts.type.medium,
    color: Colors.black34,
  },
  activityActor: {
    fontSize: Fonts.size.font11,
    color: Colors.grey69,
    marginTop: hp(2),
  },
  activityTime: {
    fontSize: Fonts.size.font10,
    color: Colors.grey69,
    alignSelf: 'flex-start',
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
});