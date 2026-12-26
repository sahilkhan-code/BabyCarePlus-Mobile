import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SectionList,
  Modal,
  Image,
} from 'react-native';

import API from '../../api';
import AppButton from '../../components/Common/AppButton';
import AppInput from '../../components/Common/AppInput';
import { showAlert } from '../../context/AlertContext';
import { CustomActions } from '../../components/Common/customActions';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';
import { hp, wp } from '../../components/Common/HeightWidthRation';
import { AuthContext } from '../../context/AuthContext';
import HistoryBarChart from '../../components/Common/HistoryBarChart'
import DateFilter from '../../components/Common/DateFilter'
import CustomDatePicker from '../../components/Common/CustomDatePicker'
import ManualAddModal from '../../components/Common/ManualAddModal'
import TimelineCard from './TimeLineCard';
import styles from './HistoryScreen.styles';
import moment from 'moment';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { groupLast7Days } from '../../utils/historyChartHelper'
import DraggableFab from '../../components/DraggableFab';
import eventBus from '../../utils/eventBus';
import { canEditChildData } from '../../utils/childPermissions';


const MAIN_TABS = ['All', 'Feeding', 'Sleep', 'Diaper'];
const FEED_TABS = ['Breastfeeding', 'Bottle', 'Solids'];

const getTimeGroup = date => {
  const h = date.getHours();
  if (h >= 5 && h < 12) return 'Morning';
  if (h >= 12 && h < 17) return 'Afternoon';
  if (h >= 17 && h < 21) return 'Evening';
  return 'Night';
};

const GROUP_ICON = {
  Morning: '🌅',
  Afternoon: '☀️',
  Evening: '🌇',
  Night: '🌙',
};

const feedTabMatches = (tab, feedTypeValue) => {
  if (tab === 'Breastfeeding') return feedTypeValue === 'BREASTFEEDING';
  if (tab === 'Bottle') return feedTypeValue === 'BOTTLE';
  return feedTypeValue === 'SOLID';
};
const parseNursingSplit = (noteValue) => {
  if (!noteValue) return null;
  const match = String(noteValue).match(/Nursing split - Left:\s*([0-9:]+),\s*Right:\s*([0-9:]+)/i);
  if (!match) return null;
  return { left: match[1], right: match[2] };
};

const clockToSeconds = (clockValue) => {
  const parts = String(clockValue || '')
    .split(':')
    .map((v) => Number(v));
  if (!parts.length || parts.some((v) => Number.isNaN(v) || v < 0)) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0];
};

const secondsToClock = (totalSec) => {
  const s = Math.max(0, Number(totalSec || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60)
    .toString()
    .padStart(2, '0');
  const sec = (s % 60).toString().padStart(2, '0');
  return h > 0 ? `${h}:${m}:${sec}` : `${m}:${sec}`;
};
const getUserNoteWithoutSplit = (noteValue) => {
  if (!noteValue) return null;
  const cleaned = String(noteValue)
    .replace(/\n?Nursing split - Left:\s*[0-9:]+,\s*Right:\s*[0-9:]+/gi, '')
    .trim();
  return cleaned || null;
};
const getFeedTitle = (feed) => {
  if (feed.feedType === 'BREASTFEEDING') return 'Nursing';
  if (feed.feedType === 'BOTTLE') return 'Bottle Feeding';
  if (feed.feedType === 'SOLID') return 'Solids';
  return 'Feeding';
};
const getFeedSubtitle = (feed) => {
  if (feed.feedType === 'BREASTFEEDING') {
    const split = parseNursingSplit(feed.note);
    const total = `${Math.round((feed.durationSec || 0) / 60)} min`;
    if (!split) return total;
    return `${total} - L ${split.left} - R ${split.right}`;
  }
  if (feed.feedType === 'BOTTLE') return `${feed.amountMl || 0} ml`;
  if (feed.feedType === 'SOLID') {
    const food = feed.foodName || 'Solid food';
    return feed.quantity ? `${food} - ${feed.quantity}` : food;
  }
  return 'Logged';
};

const mergeNursingNoteWithSplit = (userNote, leftSec, rightSec) => {
  const splitLine = `Nursing split - Left: ${secondsToClock(leftSec)}, Right: ${secondsToClock(rightSec)}`;
  const cleanUserNote = String(userNote || '').trim();
  if (cleanUserNote) return `${cleanUserNote}\n${splitLine}`;
  return splitLine;
};

const formatLoggedBy = (value) => {
  const raw = String(value || '').trim();
  if (!raw) return '';
  const left = raw.includes('@') ? raw.split('@')[0] : raw;
  const firstToken = left.split(/[.\s_-]+/).filter(Boolean)[0] || left;
  return firstToken.charAt(0).toUpperCase() + firstToken.slice(1);
};

export default function HistoryScreen() {

  const { activeChild } = useContext(AuthContext);
  const canEditCurrentChild = canEditChildData(activeChild);
  const [fromDate, setFromDate] = useState(() => moment().subtract(6, 'days').startOf('day').toDate());
  const [toDate, setToDate] = useState(() => new Date());
  const request = useRef(0);
  const [activeTab, setActiveTab] = useState('All');
  const [feedTab, setFeedTab] = useState('Breastfeeding');
  const [feeding, setFeeding] = useState([]);
  const [sleep, setSleep] = useState([]);
  const [diaper, setDiaper] = useState([]);

  const [loading, setLoading] = useState(false);
  const [actionItem, setActionItem] = useState(null);
  const [showActions, setShowActions] = useState(false);
  const [editVisible, setEditVisible] = useState(false);
  const [durationEdited, setDurationEdited] = useState(false);
  const [editDuration, setEditDuration] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editFoodName, setEditFoodName] = useState('');
  const [editQuantity, setEditQuantity] = useState('');
  const [editDiaperType, setEditDiaperType] = useState('');
  const [editLeftMin, setEditLeftMin] = useState('');
  const [editRightMin, setEditRightMin] = useState('');
  const [editNote, setEditNote] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [manualDate, setManualDate] = useState(new Date());
  const [showFilter, setShowFilter] = useState(false);
  const [expandedDays, setExpandedDays] = useState({});
  const [chartRange, setChartRange] = useState('7D');
  const [chartStat, setChartStat] = useState('TOTAL'); // TOTAL or AVG

  const chooseRange = range => {
    const end = moment();
    setChartRange(range);
    setToDate(end.toDate());
    setFromDate(end.subtract(range === '7D' ? 6 : 29, 'days').startOf('day').toDate());
  };

  const loadData = useCallback(async () => {
    const id = ++request.current;
    if (!activeChild) return;
    setLoading(true);

    const [feedRes, sleepRes, diaperRes] = await Promise.all([
      API.feeding.getRange(activeChild.id, fromDate, toDate),
      API.sleep.getRange(activeChild.id, fromDate, toDate),
      API.diaper?.getRange?.(activeChild.id, fromDate, toDate) // safe
    ]);

    if (id !== request.current) return;
    if (!feedRes?.success || !sleepRes?.success || !diaperRes?.success) {
      if (!feedRes?.success) setFeeding([]);
      if (!sleepRes?.success) setSleep([]);
      if (!diaperRes?.success) setDiaper([]);
      showAlert({ title: 'Incomplete history', message: 'Some records could not be loaded. Refresh to retry.' });
    }
    if (feedRes?.success) {
      const list = feedRes?.data?.data || [];
      setFeeding(Array.isArray(list) ? list.filter(row => row.endedAt) : []);
    }

    if (sleepRes?.success) {
      const list = sleepRes?.data?.data || [];
      setSleep(Array.isArray(list) ? list.filter(row => row.endedAt) : []);
    }

    if (diaperRes?.success) {
      const list = diaperRes?.data?.data || [];
      setDiaper(Array.isArray(list) ? list : []);
    }
    setLoading(false);
  }, [activeChild, fromDate, toDate]);

  useEffect(() => {
    if (!activeChild) return;
    loadData();
  }, [activeChild, loadData]);

  useEffect(() => {
    const onChildSync = (payload) => {
      const eventChildId = Number(payload?.childId);
      if (!activeChild?.id || eventChildId !== Number(activeChild.id)) return;
      loadData();
    };

    eventBus.on('CHILD_SYNC', onChildSync);
    eventBus.on('OFFLINE_SYNCED', loadData);
    return () => {
      eventBus.off('CHILD_SYNC', onChildSync);
      eventBus.off('OFFLINE_SYNCED', loadData);
    };
  }, [activeChild?.id, loadData]);

  const saveDiaper = async payload => {
    if (!canEditCurrentChild) {
      showAlert({ title: 'Read-only access', message: 'Viewer can only view child activity logs.' });
      return;
    }
    try {
      const res = await API.diaper?.manualAdd?.({
        childId: activeChild.id,
        type: payload.type,
        time: new Date(payload.time).toISOString(),
        note: payload.note || null,
      });

      if (res?.queued) {
        setShowAddModal(false);
        return;
      }
      if (!res?.success) {
        showAlert({ title: 'Error', message: res?.error || 'Failed to save diaper' });
        return;
      }

      setShowAddModal(false);
      await loadData();
    } catch (e) {
      showAlert({ title: 'Error', message: 'Failed to save diaper' });
    }
  };
  const chartData = useMemo(() => {
    const raw = [];
    const add = (date, val) => {
      if (!date) return;
      raw.push({ date: new Date(date), value: val });
    };

    /* ---------- BUILD RAW DATA ---------- */
    if (activeTab === 'All') {
      feeding.forEach(f => add(f.startedAt, 1));
      sleep.forEach(s => add(s.startedAt, 1));
      diaper.forEach(d => add(d.time || d.createdAt, 1));
    } else if (activeTab === 'Feeding') {
      feeding.filter(f => feedTabMatches(feedTab, f.feedType))
        .forEach(f => {
          let v = 0;
          if (f.feedType === 'BREASTFEEDING') {
            v = Math.round((f.durationSec || 0) / 60);
          } else if (f.feedType === 'BOTTLE') {
            v = Number(f.amountMl || 0);
          } else if (f.feedType === 'SOLID') {
            v = 1;
          }
          add(f.startedAt, v);
        });
    } else if (activeTab === 'Sleep') {
      sleep.forEach(s => add(s.startedAt, Math.round((s.durationSec || 0) / 60)));
    } else if (activeTab === 'Diaper') {
      diaper.forEach(d => add(d.time || d.createdAt, 1));
    }

    if (!raw.length) return [];

    /* ---------- GROUP BY DATE ---------- */
    const byDay = {};
    raw.forEach(r => {
      const k = moment(r.date).format('YYYY-MM-DD');
      if (!byDay[k]) byDay[k] = { date: r.date, value: 0 };
      byDay[k].value += r.value;
    });

    const dayList = Object.values(byDay).sort((a, b) => a.date - b.date);

    /* ---------- HANDLE RANGES ---------- */
    if (chartRange === '7D' || chartRange === '30D') {
      const limit = chartRange === '7D' ? 7 : 30;
      return dayList.slice(-limit).map(d => ({
        label: moment(d.date).format('DD MMM'),
        value: d.value,
      }));
    }

    return [];
  }, [feeding, sleep, diaper, activeTab, feedTab, chartRange]);


  const saveFeed = async payload => {
    if (!canEditCurrentChild) {
      showAlert({ title: 'Read-only access', message: 'Viewer can only view child activity logs.' });
      return;
    }
    try {
      const res = await API.feeding.manualAdd({
        childId: activeChild.id,
        feedType: payload.feedType,
        startedAt: new Date(payload.startedAt).toISOString(),
        durationSec: payload.durationSec || null,
        amountMl: payload.amountMl || null,
        note: payload.note || null,
      });

      if (res?.queued) {
        setShowAddModal(false);
        return;
      }
      if (!res.success) {
        showAlert({ title: 'Error', message: res.error || 'Failed to save feed' });
        return;
      }

      setShowAddModal(false);
      await loadData();
    } catch (e) {
      console.error('manual add feed error:', e);
      showAlert({ title: 'Error', message: 'Failed to save feed' });
    }
  };

  const saveSleep = async payload => {
    if (!canEditCurrentChild) {
      showAlert({ title: 'Read-only access', message: 'Viewer can only view child activity logs.' });
      return;
    }
    try {
      const res = await API.sleep.manualAdd({
        childId: activeChild.id,
        startedAt: new Date(payload.startedAt).toISOString(),
        durationSec: payload.durationSec,
        note: payload.note || null,
      });

      if (res?.queued) {
        setShowAddModal(false);
        return;
      }
      if (!res.success) {
        showAlert({ title: 'Error', message: res.error || 'Failed to save sleep' });
        return;
      }

      setShowAddModal(false);
      await loadData();
    } catch (e) {
      console.error('manual add sleep error:', e);
      showAlert({ title: 'Error', message: 'Failed to save sleep' });
    }
  };

  const timeline = useMemo(() => {

    if (!feeding && !sleep && !diaper) return [];

    let items = [];

    if (activeTab === 'All' || activeTab === 'Feeding') {
      feeding
        .filter(f =>
          activeTab === 'Feeding'
            ? feedTabMatches(feedTab, f.feedType)
            : true
        )
        .forEach(f => {
          items.push({
            id: `feed-${f.id}`,
            type: 'feed',
            rawId: f.id,
            payload: f,
            time: new Date(f.startedAt),
            title: getFeedTitle(f),
            subtitle: `${getFeedSubtitle(f)}${f.createdByName ? ` - by ${formatLoggedBy(f.createdByName)}` : ''}`,
            note: getUserNoteWithoutSplit(f.note),
          });
        });
    }
    if (activeTab === 'All' || activeTab === 'Sleep') {
      sleep.forEach(s => {
        items.push({
          id: `sleep-${s.id}`,
          type: 'sleep',
          rawId: s.id,
          payload: s,
          time: new Date(s.startedAt),
          title: 'Sleep',
          subtitle: `${Math.round((s.durationSec || 0) / 60)} min / ${((s.durationSec || 0) / 3600).toFixed(1)} hrs${s.createdByName ? ` - by ${formatLoggedBy(s.createdByName)}` : ''}`,
          note: s.note,
        });
      });
    }
    if (activeTab === 'All' || activeTab === 'Diaper') {
      diaper.forEach(d => {
        items.push({
          id: `diaper-${d.id}`,
          type: 'diaper',
          rawId: d.id,
          payload: d,
          time: new Date(d.time || d.createdAt),
          subtitle: d.type
            ? `${d.type}${d.color ? ` (${d.color})` : ''}${d.consistency ? ` • ${d.consistency}` : ''}`
            : 'Changed',
          note: d.note,
        });
      });
    }

    return items.sort((a, b) => b.time - a.time);

  }, [feeding, sleep, diaper, activeTab, feedTab]);

  const groupedTimeline = useMemo(() => {
    const dateGroups = {};

    timeline.forEach(item => {

      const dateKey = moment(item.time).format('DD MMM YYYY');
      const timeKey = getTimeGroup(item.time);

      if (!dateGroups[dateKey]) {
        dateGroups[dateKey] = {
          date: dateKey,
          items: [],
        };
      }

      dateGroups[dateKey].items.push({
        ...item,
        timeGroup: timeKey,
      });
    });


    const sections = [];

    Object.keys(dateGroups).forEach(date => {
      const fullList = dateGroups[date].items.sort(
        (a, b) => b.time - a.time
      );

      const key = date;

      const visibleCount = expandedDays[key] || 5;

      sections.push({
        title: date,
        date,
        fullData: fullList,
        data: fullList.slice(0, visibleCount),
      });
    });

    return sections.sort(
      (a, b) =>
        moment(b.date, 'DD MMM YYYY') - moment(a.date, 'DD MMM YYYY')
    );
  }, [timeline, expandedDays]);


  const openActions = item => {
    setActionItem(item);
    setShowActions(true);
  };

  const openEdit = item => {
    setShowActions(false);
    setActionItem(item);

    setDurationEdited(false);
    setEditDuration('');
    setEditAmount('');
    setEditFoodName('');
    setEditQuantity('');
    setEditDiaperType('');
    setEditLeftMin('');
    setEditRightMin('');
    setEditNote('');

    if (item.type === 'feed') {
      if (item.payload.feedType === 'BREASTFEEDING') {
        const split = parseNursingSplit(item.payload.note);
        const leftMin = split ? Math.round(clockToSeconds(split.left) / 60) : Math.round((item.payload.durationSec || 0) / 60);
        const rightMin = split ? Math.round(clockToSeconds(split.right) / 60) : 0;
        setEditLeftMin(String(leftMin));
        setEditRightMin(String(rightMin));
        setEditNote(getUserNoteWithoutSplit(item.payload.note) || '');
      } else if (item.payload.feedType === 'BOTTLE') {
        setEditAmount(item.payload.amountMl ? String(item.payload.amountMl) : '');
        setEditNote(item.payload.note || '');
      } else if (item.payload.feedType !== 'SOLID') {
        setEditNote(item.payload.note || '');
      } else {
        setEditFoodName(item.payload.foodName || '');
        setEditQuantity(item.payload.quantity ? String(item.payload.quantity) : '');
        setEditNote(item.payload.note || '');
      }
    } else if (item.type === 'sleep') {
      setEditDuration(
        item.payload.durationSec
          ? String(Math.round(item.payload.durationSec / 60))
          : ''
      );
      setEditNote(item.payload.note || '');
    } else if (item.type === 'diaper') {
      setEditDiaperType(item.payload.type || '');
      setEditNote(item.payload.note || '');
    }

    setEditVisible(true);
  };

  const saveEdit = async () => {
    try {
      let res;
      if (actionItem.type === 'feed') {
        const feedType = actionItem?.payload?.feedType;
        if (feedType === 'BREASTFEEDING') {
          const split = parseNursingSplit(actionItem.payload.note);
          const leftSec = durationEdited ? Number(editLeftMin) * 60 : clockToSeconds(split?.left);
          const rightSec = durationEdited ? Number(editRightMin) * 60 : clockToSeconds(split?.right);
          if (durationEdited && (![leftSec, rightSec].every(Number.isSafeInteger) || leftSec < 0 || rightSec < 0 || leftSec + rightSec <= 0)) {
            showAlert({ title: 'Check duration', message: 'Enter a positive nursing duration.' });
            return;
          }
          res = await API.feeding.update(actionItem.rawId, {
            ...(durationEdited && { durationSec: leftSec + rightSec }),
            note: durationEdited || split ? mergeNursingNoteWithSplit(editNote, leftSec, rightSec) : editNote.trim() || null,
          });
        } else if (feedType === 'BOTTLE') {
          if (editAmount && (!Number.isInteger(Number(editAmount)) || Number(editAmount) <= 0)) {
            showAlert({ title: 'Check amount', message: 'Enter a positive whole number of ml.' });
            return;
          }
          res = await API.feeding.update(actionItem.rawId, {
            amountMl: editAmount ? Number(editAmount) : undefined,
            note: editNote?.trim() || null,
          });
        } else {
          res = await API.feeding.update(actionItem.rawId, {
            ...(feedType === 'SOLID' && {
              foodName: editFoodName?.trim() || null,
              quantity: editQuantity?.trim() || null,
            }),
            note: editNote?.trim() || null,
          });
        }
      } else if (actionItem.type === 'diaper') {
        res = await API.diaper?.update?.(actionItem.rawId, {
          type: editDiaperType?.trim() ? editDiaperType.trim().toUpperCase() : undefined,
          note: editNote?.trim() || null,
        });
      } else {
        const seconds = Number(editDuration) * 60;
        if (durationEdited && (!Number.isSafeInteger(seconds) || seconds <= 0)) {
          showAlert({ title: 'Check duration', message: 'Enter a positive sleep duration.' });
          return;
        }
        res = await API.sleep.update(actionItem.rawId, {
          ...(durationEdited && { durationSec: seconds }),
          note: editNote?.trim() || null,
        });
      }

      if (res.success || res.queued) {
        setEditVisible(false);
        if (!res.queued) await loadData();
      } else {
        showAlert({ title: 'Update Error', message: res.error || 'Failed to update record' });
      }
    } catch {
      showAlert({ title: 'Error', message: 'Failed to update record' });
    }
  };

  const deleteItem = item => {
    showAlert({
      title: 'Delete?',
      message: 'This cannot be undone',
      isConfirmation: true,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      onConfirm: async () => {
        let res;
        if (item.type === 'feed') {
          res = await API.feeding.delete(item.rawId);
        } else if (item.type === 'sleep') {
          res = await API.sleep.delete(item.rawId);
        } else if (item.type === 'diaper') {
          res = await API.diaper?.delete?.(item.rawId);
        }

        if (res.queued) return;
        if (res.success) {
          await loadData();
        } else {
          showAlert({ title: 'Delete Error', message: res.error || 'Failed to delete record' });
        }
      },
    });
  };

  return (
    <View style={styles.container}>
      {canEditCurrentChild ? (
        <DraggableFab
          onPress={() => { setManualDate(new Date()); setShowAddModal(true); }}
          topInset={hp(90)}
          bottomInset={hp(95)}
        />
      ) : null}


      {/* <View style={styles.topBar}>
      </View> */}

      <ManualAddModal
        key={String(showAddModal)}
        visible={canEditCurrentChild && showAddModal}
        onClose={() => setShowAddModal(false)}
        dateTime={manualDate}
        setDateTime={setManualDate}
        onSaveFeed={saveFeed}
        onSaveSleep={saveSleep}
        onSaveDiaper={saveDiaper}
      />

      <Modal visible={showFilter} transparent animationType="slide">
        <TouchableOpacity
          style={styles.filterBackdrop}
          activeOpacity={1}
          onPress={() => setShowFilter(false)}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={styles.filterSheet}
            onPress={() => { }}
          >

            <View style={styles.dragBar} />

            <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}>
              <Text style={styles.filterTitle}>Select Date Range</Text>
            </View>

            <DateFilter
              fromDate={fromDate}
              toDate={toDate}
              onPressFrom={() => setShowDatePicker(true)}
              onPressTo={() => setShowDatePicker(true)}
              onClear={() => {
                chooseRange('7D');
              }}
            />

            <AppButton
              title="Apply Filter"
              onPress={() => setShowFilter(false)}
              addStyle={{ marginTop: hp(10) }}
            />

          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      <View style={styles.disclaimerBar}>
        <Icon name="information" size={14} color={colors.blueTheme} />
        <Text style={styles.disclaimerText}>
          Displaying max 30 days of history for optimal performance
        </Text>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', }}>
        <View style={styles.tabContainer}>
          {MAIN_TABS.map(t => {
            const isActive = activeTab === t;
            return (
              <TouchableOpacity
                key={t}
                onPress={() => setActiveTab(t)}
                activeOpacity={0.8}
                style={[
                  styles.tabPill,
                  isActive && styles.tabPillActive,
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    isActive && styles.tabTextActive,
                  ]}
                >
                  {t}
                </Text>
              </TouchableOpacity>
            );
          })}

        </View>
        <View style={styles.rightActions}>
          <TouchableOpacity
            onPress={() => setShowFilter(!showFilter)}
            style={styles.filterBtn}
          >
            <Icon
              name={showFilter ? 'close' : 'tune-variant'}
              size={20}
              color={colors.blueTheme}
            />
          </TouchableOpacity>
        </View>
      </View>

      <SectionList
        style={{ flex: 1 }}
        ListHeaderComponent={
          <>
            {activeTab === 'Feeding' && (
              <View style={styles.subTabRow}>
                {FEED_TABS.map(t => (
                  <TouchableOpacity
                    key={t}
                    onPress={() => setFeedTab(t)}
                    style={[styles.subTab, feedTab === t && styles.subTabActive]}
                  >
                    <Text
                      style={[
                        styles.subTabText,
                        feedTab === t && styles.subTabTextActive,
                      ]}
                    >
                      {t}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <View style={styles.chartSection}>


              {chartData.length > 0 ? (
                <HistoryBarChart
                  key={`chart-${activeTab}-${feedTab}-${chartRange}`}
                  data={chartData}
                  title={`Daily ${activeTab}`}
                  dateRangeText={`${moment(fromDate).format('D MMM')} — ${moment(toDate).format('D MMM, YYYY')}`}
                  range={chartRange}
                  onRangeChange={chooseRange}
                  isSleep={activeTab === 'Sleep'}
                  yAxisUnit={
                    activeTab === 'Feeding'
                      ? feedTab === 'Breastfeeding' ? 'min' : feedTab === 'Bottle' ? 'ml' : 'count'
                      : activeTab === 'Sleep' ? 'min' : 'count'
                  }
                  xAxisLabel={chartRange.includes('D') ? 'Days' : 'Months'}
                />
              ) : (
                <View style={styles.noDataChart}>
                  <Text style={styles.noDataText}>Not enough data for this range</Text>
                </View>
              )}
            </View>
          </>
        }
          sections={groupedTimeline}
          keyExtractor={item => item.id}
          contentContainerStyle={{ paddingBottom: hp(40) }}
          renderSectionHeader={({ section }) => (
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionDate}>{section.date}</Text>
            </View>
          )}
          renderItem={({ item, index, section }) => {
            const prev = section.data[index - 1];
            const showTimeLabel = !prev || prev.timeGroup !== item.timeGroup;

            return (
              <View style={{ marginBottom: 4 }}>
                {showTimeLabel && (
                  <Text style={styles.timeGroupLabel}>
                    {GROUP_ICON[item.timeGroup]} {item.timeGroup}
                  </Text>
                )}
                <TimelineCard
                  item={item}
                  onLongPress={canEditCurrentChild ? () => openActions(item) : undefined}
                />
              </View>
            );
          }}
          renderSectionFooter={({ section }) => {
            const key = section.date;
            const full = section.fullData || [];
            const visibleCount = expandedDays[key] || 5;

            // If total entries <= 5, no button needed
            if (full.length <= 5) return null;

            const isFullyExpanded = visibleCount >= full.length;

            return (
              <TouchableOpacity
                onPress={() => {
                  if (isFullyExpanded) {
                    setExpandedDays(prev => ({
                      ...prev,
                      [key]: 5,
                    }));
                  } else {
                    setExpandedDays(prev => ({
                      ...prev,
                      [key]: visibleCount + 5,
                    }));
                  }
                }}
                style={{ paddingVertical: 10 }}
              >
                <Text style={{ color: colors.blueTheme, fontSize: fonts.size.font14, fontFamily: fonts.type.regular, textAlign: 'right' }}>
                  {isFullyExpanded
                    ? 'See less'
                    : `See more (${full.length - visibleCount} more)`}
                </Text>
              </TouchableOpacity>
            );
          }}


          ListEmptyComponent={
            !loading && (
              <View style={styles.emptyState}>
                <Text style={styles.emptyEmoji}>🍼😴</Text>
                <Text style={styles.emptyTitle}>No activity yet</Text>
                <Text style={styles.emptySub}>
                  Start tracking feeding or sleep to see history here
                </Text>
              </View>
            )
          }
        />

      {canEditCurrentChild ? (
        <CustomActions
          visible={showActions}
          title="Actions"
          onCancel={() => setShowActions(false)}
          options={[
            { label: 'Edit', icon: 'pencil', onPress: () => openEdit(actionItem) },
            {
              label: 'Delete',
              icon: 'delete',
              destructive: true,
              onPress: () => deleteItem(actionItem),
            },
          ]}
        />
      ) : null}

      <Modal visible={canEditCurrentChild && editVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Edit</Text>

            {actionItem?.type === 'feed' && actionItem?.payload?.feedType === 'BREASTFEEDING' && (
              <View style={styles.editRow}>
                <View style={[styles.editHalf, styles.editHalfSpacer]}>
                  <AppInput
                    label="Left min"
                    placeholder="0"
                    placeholderTextColor={colors.black}
                    value={editLeftMin}
                    onChangeText={value => { setDurationEdited(true); setEditLeftMin(value); }}
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.editHalf}>
                  <AppInput
                    label="Right min"
                    placeholder="0"
                    placeholderTextColor={colors.black}
                    value={editRightMin}
                    onChangeText={value => { setDurationEdited(true); setEditRightMin(value); }}
                    keyboardType="numeric"
                  />
                </View>
              </View>
            )}

            {actionItem?.type === 'sleep' && (
              <AppInput
                label="Duration (minutes)"
                placeholder="Enter duration"
                placeholderTextColor={colors.black}
                value={editDuration}
                onChangeText={value => { setDurationEdited(true); setEditDuration(value); }}
                keyboardType="numeric"
              />
            )}

            {actionItem?.type === 'feed' && actionItem?.payload?.feedType === 'BOTTLE' && (
              <AppInput
                label="Amount (ml)"
                placeholder="Enter amount"
                placeholderTextColor={colors.black}
                value={editAmount}
                onChangeText={setEditAmount}
                keyboardType="numeric"
              />
            )}

            {actionItem?.type === 'feed' && actionItem?.payload?.feedType === 'SOLID' && (
              <>
                <AppInput
                  label="Food name"
                  placeholder="Enter food"
                  placeholderTextColor={colors.black}
                  value={editFoodName}
                  onChangeText={setEditFoodName}
                />
                <AppInput
                  label="Quantity"
                  placeholder="Optional"
                  placeholderTextColor={colors.black}
                  value={editQuantity}
                  onChangeText={setEditQuantity}
                />
              </>
            )}

            {actionItem?.type === 'diaper' && (
              <AppInput
                label="Type"
                placeholder="WET / DIRTY / MIXED / DRY"
                placeholderTextColor={colors.black}
                value={editDiaperType}
                onChangeText={setEditDiaperType}
              />
            )}

            <AppInput
              label="Note"
              placeholder="Add note"
              placeholderTextColor={colors.black}
              value={editNote}
              onChangeText={setEditNote}
              multiline
              addStyle={{ minHeight: hp(50), textAlignVertical: 'top' }}
              addStyleContainer={{ minHeight: hp(75), alignItems: 'flex-start', paddingTop: hp(10) }}
            />

            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditVisible(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={saveEdit}>
                <Text style={styles.saveText}>Save Changes</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <CustomDatePicker
        visible={showDatePicker}
        fromDate={fromDate}
        toDate={toDate}
        maxDate={moment().format('YYYY-MM-DD')}
        onApply={(from, to) => {
          const diffDays = moment(to).diff(moment(from), 'days');
          if (!Number.isFinite(diffDays) || diffDays < 0 || diffDays >= 30) {
            showAlert({ title: 'Limit', message: 'Please select max 30 days range' });
            return;
          }
          setChartRange(diffDays < 7 ? '7D' : '30D');
          setFromDate(from);
          setToDate(to);
          setShowDatePicker(false);
          setShowFilter(false);
        }}
        onClose={() => {
          setShowDatePicker(false);
        }}
      />
    </View>
  );
}

