import { finishTimer } from '../../services/finishTimer';
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  Image,
  NativeModules,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Slider from '@react-native-community/slider';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import API from '../../api';
import AppInput from '../../components/Common/AppInput';
import SwipeableSheet from './SwipeableSheet';
import { showAlert } from '../../context/AlertContext';
import { AuthContext } from '../../context/AuthContext';
import { FeedRunningContext } from '../../context/FeedRunningContext';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';
import { hp, wp } from '../../components/Common/HeightWidthRation';
import { useAppTheme } from '../../context/AppThemeContext';

const { FeedingModule } = NativeModules;

const FEED_TYPES = ['Nursing', 'Bottle', 'Other Food'];
const REMINDER_OPTIONS = [2, 5, 10];
const FOOD_COLUMNS = 4;
const FOOD_ROWS = 3;
const FOODS_PER_PAGE = FOOD_COLUMNS * FOOD_ROWS;
const FOOD_PAGE_WIDTH = Dimensions.get('window').width - wp(48);
const POPULAR_FOODS = [
  { key: 'banana', label: 'banana', imageUrl: 'https://images.unsplash.com/photo-1574226516831-e1dff420e37f?w=240&h=240&fit=crop&auto=format' },
  { key: 'apple', label: 'apple', imageUrl: 'https://images.unsplash.com/photo-1567306226416-28f0efdc88ce?w=240&h=240&fit=crop&auto=format' },
  { key: 'avocado', label: 'avocado', imageUrl: 'https://images.unsplash.com/photo-1601039641847-7857b994d704?w=240&h=240&fit=crop&auto=format' },
  { key: 'rice cereal', label: 'rice cereal', imageUrl: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=240&h=240&fit=crop&auto=format' },
  { key: 'sweet potato', label: 'sweet potato', imageUrl: 'https://images.unsplash.com/photo-1596097635121-14b63b7a0c19?w=240&h=240&fit=crop&auto=format' },
  { key: 'oatmeal', label: 'oatmeal', imageUrl: 'https://images.unsplash.com/photo-1517673400267-0251440c45dc?w=240&h=240&fit=crop&auto=format' },
  { key: 'spinach', label: 'spinach', imageUrl: 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=240&h=240&fit=crop&auto=format' },
  { key: 'chicken', label: 'chicken', imageUrl: 'https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=240&h=240&fit=crop&auto=format' },
  { key: 'peas', label: 'peas', imageUrl: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=240&h=240&fit=crop&auto=format' },
  { key: 'pear', label: 'pear', imageUrl: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=240&h=240&fit=crop&auto=format' },
  { key: 'yogurt', label: 'yogurt', imageUrl: 'https://images.unsplash.com/photo-1571212515416-fca88ce66e65?w=240&h=240&fit=crop&auto=format' },
  { key: 'carrot', label: 'carrot', imageUrl: 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=240&h=240&fit=crop&auto=format' },
];
const FOOD_EMOJI = {
  banana: '🍌',
  apple: '🍎',
  avocado: '🥑',
  'rice cereal': '🥣',
  'sweet potato': '🍠',
  oatmeal: '🌾',
  spinach: '🥬',
  chicken: '🍗',
  peas: '🫛',
  pear: '🍐',
  yogurt: '🥛',
  carrot: '🥕',
};

const formatClock = (totalSeconds) => {
  const s = Math.max(0, Number(totalSeconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60)
    .toString()
    .padStart(2, '0');
  const sec = (s % 60).toString().padStart(2, '0');
  return h > 0 ? `${h}:${m}:${sec}` : `${m}:${sec}`;
};

const getApiFeedType = (feedType) => {
  if (feedType === 'Nursing') return 'Breastfeeding';
  if (feedType === 'Bottle') return 'Bottle';
  return 'Solid';
};

export default function FeedSheet({ visible, onClose, onSave }) {
  const { activeChild } = useContext(AuthContext);
  const {
    recovery,
    running,
    setRunning,
    paused,
    setPaused,
    sessionId,
    setSessionId,
    childId: timerChildId,
    setChildId,
  } = useContext(FeedRunningContext);

  const [feedType, setFeedType] = useState('Nursing');
  const starting = useRef(false);
  const closing = useRef(onClose);
  closing.current = onClose;
  const [clock, setClock] = useState(null);
  const currentSide = clock?.side || 'LEFT';
  const sideSecondsLive = { left: clock?.left || 0, right: clock?.right || 0 };
  const totalSecondsLive = clock?.seconds || 0;

  const [amount, setAmount] = useState('');

  const [foodName, setFoodName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [selectedFoods, setSelectedFoods] = useState([]);
  const [customFoods, setCustomFoods] = useState([]);

  const [note, setNote] = useState('');
  const [reminderMin, setReminderMin] = useState(null);
  const [customReminder, setCustomReminder] = useState('');
  const [isCustomReminder, setIsCustomReminder] = useState(false);


  const foodPages = useMemo(() => {
    const pages = [];
    for (let i = 0; i < POPULAR_FOODS.length; i += FOODS_PER_PAGE) {
      pages.push(POPULAR_FOODS.slice(i, i + FOODS_PER_PAGE));
    }
    return pages;
  }, []);

  useEffect(() => {
    if ((!visible && !running) || !activeChild?.id) return;
    let cancelled = false;
    const sync = async () => {
      const native = await FeedingModule?.getCurrentTimer();
      if (cancelled || !native) return;
      if (!native.running) {
        if (!starting.current && !running) setClock(null);
        return;
      }
      if (!visible) {
        if (native.sessionId === sessionId) setPaused(native.paused);
        return;
      }
      if (native.sessionId !== sessionId || timerChildId !== activeChild.id || !native.side) {
        showAlert({ title: 'Nursing timer in use', message: 'Check the selected child and active timer.' });
        closing.current();
        return;
      }
      setClock(last => last?.seconds === native.seconds && last?.side === native.side &&
        last?.paused === native.paused ? last : native);
      setPaused(native.paused);
      setFeedType('Nursing');
    };
    sync().catch(() => {});
    const timer = running && !paused
      ? setInterval(() => sync().catch(() => {}), visible ? 500 : 5000)
      : null;
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [visible, activeChild?.id, running, paused, sessionId, timerChildId, setPaused]);

  useEffect(() => {
    if (!running) return;

    let min = null;
    if (isCustomReminder && customReminder) {
      min = parseInt(customReminder, 10);
    } else if (!isCustomReminder && reminderMin) {
      min = reminderMin;
    }

    if (!min || min <= 0) return;
    FeedingModule.updateReminder(min);
  }, [running, reminderMin, customReminder, isCustomReminder]);

  const resetAll = () => {
    setRunning(false);
    setPaused(false);
    setSessionId(null);
    setChildId(null);
    setFeedType('Nursing');
    setClock(null);

    setAmount('');
    setFoodName('');
    setQuantity('');
    setSelectedFoods([]);
    setCustomFoods([]);
    setNote('');

    setReminderMin(null);
    setCustomReminder('');
    setIsCustomReminder(false);
  };

  const startNursing = async selectedSide => {
    if (recovery?.blocked) {
      showAlert({ title: 'Nursing timer in use', message: 'Return to the child who started the timer.' });
      return;
    }
    if (starting.current) return;
    starting.current = true;
    try {
      const native = await FeedingModule?.getCurrentTimer();
      if (!native || native.running) {
        showAlert({ title: 'Check nursing timer', message: native?.running
          ? 'A timer is already running. Check the selected child before starting another.'
          : 'The device timer is unavailable. Use manual entry in History.' });
        return;
      }
      await beginNursing(selectedSide);
    } catch {
      showAlert({ title: 'Could not start timer', message: 'Check the active session before retrying.' });
    } finally {
      starting.current = false;
    }
  };

  const beginNursing = async selectedSide => {
    const side = selectedSide || currentSide;

    const res = await API.feeding.start({
      childId: activeChild.id,
      feedType: getApiFeedType('Nursing'),
      sideStarted: side,
    });

    if (!res.success) {
      showAlert({ title: 'Could not start feed', message: res.error });
      return;
    }

    const id = res.data?.data?.id;
    setSessionId(id);
    setChildId(activeChild.id);
    setClock({ side, seconds: 0, left: 0, right: 0 });
    setRunning(true);
    setPaused(false);

    let reminderToSend = null;
    if (isCustomReminder && customReminder) {
      reminderToSend = parseInt(customReminder, 10);
    } else if (reminderMin) {
      reminderToSend = reminderMin;
    }
    FeedingModule.start(id, reminderToSend || 0, side);
    if (reminderToSend) {
      FeedingModule.updateReminder(reminderToSend);
    }
  };

  const switchNursingSide = async (targetSide) => {
    if (!sessionId || targetSide === currentSide) return;

    const snapshot = await FeedingModule.switchSide(sessionId, targetSide);
    if (snapshot.sessionId === sessionId && snapshot.running) {
      setClock(snapshot);
      recovery?.checkpoint(snapshot);
    }
  };

  const pauseNursing = async () => {
    FeedingModule.pause();
    const snapshot = await FeedingModule.getCurrentTimer();
    setClock(snapshot);
    setPaused(snapshot.paused);
  };

  const resumeNursing = async () => {
    FeedingModule.resume();
    setPaused(false);
  };

  const onSideCirclePress = async (side) => {
    if (!running) {
      await startNursing(side);
      return;
    }

    if (paused) {
      await resumeNursing();
      if (side !== currentSide) {
        await switchNursingSide(side);
      }
      return;
    }

    if (side !== currentSide) {
      await switchNursingSide(side);
      return;
    }

    await pauseNursing();
  };

  const applyReminder = (min) => {
    setReminderMin(min);
    setIsCustomReminder(false);
    setCustomReminder('');
    if (running) FeedingModule.updateReminder(min);
  };

  const applyCustomReminder = () => {
    const min = parseInt(customReminder, 10);
    if (!min || min <= 0) return;
    setReminderMin(min);
    setIsCustomReminder(true);
    if (running) FeedingModule.updateReminder(min);
  };

  const saving = useRef(false);
  const [isSaving, setIsSaving] = useState(false);

  const saveManual = async payload => {
    const res = await API.feeding.manualAdd(payload);
    if (!res.success && !res.queued) {
      showAlert({ title: 'Could not save feed', message: res.error || 'Please try again.' });
      return;
    }
    if (res.success) onSave?.(res.data?.data || payload);
    resetAll();
    onClose();
  };

  const saveBottle = async () => {
    const amountMl = Number(amount);
    if (!Number.isSafeInteger(amountMl) || amountMl <= 0) {
      showAlert({ title: 'Amount required', message: 'Please add bottle amount in ml.' });
      return;
    }

    const payload = {
      childId: activeChild.id,
      feedType: getApiFeedType('Bottle'),
      amountMl,
      note,
      startedAt: new Date().toISOString(),
    };

    return saveManual(payload);
  };

  const saveOtherFood = async () => {
    const typedCustom = foodName.trim();
    const allFoods = [
      ...selectedFoods,
      ...customFoods,
      ...(typedCustom ? [typedCustom] : []),
    ]
      .map((x) => String(x || '').trim())
      .filter(Boolean)
      .filter((value, idx, arr) => arr.findIndex((v) => v.toLowerCase() === value.toLowerCase()) === idx);

    if (!allFoods.length) {
      showAlert({ title: 'Food required', message: 'Please select or add at least one food.' });
      return;
    }

    const payload = {
      childId: activeChild.id,
      feedType: getApiFeedType('Other Food'),
      foodName: allFoods.join(', '),
      quantity: quantity.trim() || null,
      note,
      startedAt: new Date().toISOString(),
    };

    return saveManual(payload);
  };

  const toggleFood = (foodLabel) => {
    setSelectedFoods((prev) => {
      const exists = prev.some((x) => x.toLowerCase() === foodLabel.toLowerCase());
      if (exists) return prev.filter((x) => x.toLowerCase() !== foodLabel.toLowerCase());
      return [...prev, foodLabel];
    });
  };

  const addCustomFood = () => {
    const value = foodName.trim();
    if (!value) return;
    const already = [...selectedFoods, ...customFoods].some(
      (x) => x.toLowerCase() === value.toLowerCase()
    );
    if (already) {
      setFoodName('');
      return;
    }
    setCustomFoods((prev) => [...prev, value]);
    setFoodName('');
  };

  const removeFood = (foodLabel) => {
    setSelectedFoods((prev) => prev.filter((x) => x.toLowerCase() !== foodLabel.toLowerCase()));
    setCustomFoods((prev) => prev.filter((x) => x.toLowerCase() !== foodLabel.toLowerCase()));
  };

  const saveNursing = async (close = true) => {
    if (!sessionId) return;

    const native = await FeedingModule.getCurrentTimer().catch(() => null);
    if (!native?.running || native.sessionId !== sessionId || !native.side || timerChildId !== activeChild.id) {
      showAlert({ title: 'Timer changed', message: 'Reopen the feed tracker to check the active session.' });
      return;
    }
    const sideNote = `Nursing split - Left: ${formatClock(native.left)}, Right: ${formatClock(native.right)}`;
    const mergedNote = note?.trim() ? `${note.trim()}\n${sideNote}` : sideNote;

    const payload = {
      sessionId,
      childId: activeChild.id,
      durationSec: native.seconds,
      note: mergedNote,
      sideEnded: native.side,
    };

    const res = await API.feeding.stop(payload);
    if (!res.success) {
      showAlert({ title: 'Could not save feed', message: res.error });
      return;
    }
    if (onSave) {
      onSave(res.data?.data || payload);
    }

    FeedingModule.stop();
    resetAll();
    if (close) onClose();
    return true;
  };

  const saveFeed = async () => {
    // A second press can arrive before React disables the button.
    if (saving.current || starting.current || !visible) return;
    if (feedType === 'Nursing' && !running) return startNursing(currentSide);
    saving.current = true;
    setIsSaving(true);
    try {
      if (feedType === 'Bottle') await saveBottle();
      else if (feedType === 'Other Food') await saveOtherFood();
      else await saveNursing();
    } finally {
      saving.current = false;
      setIsSaving(false);
    }
  };

  return (
    <SwipeableSheet visible={visible} onClose={onClose}>
      <ScrollView
        pointerEvents={isSaving || !visible ? 'none' : 'auto'}
        style={styles.sheetScroll}
        contentContainerStyle={styles.sheetContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
          <Icon name="close" size={22} color={colors.grey6A} />
        </TouchableOpacity>

        <View style={styles.typeRow}>
          {FEED_TYPES.map((type) => (
            <Chip
              key={type}
              label={type}
              active={feedType === type}
              onPress={() => {
                if (feedType === type) return;
                if (running && feedType === 'Nursing') {
                  showAlert({
                    title: 'Nursing in progress',
                    message: 'Stop current nursing first?',
                    isConfirmation: true,
                    confirmText: 'Stop & switch',
                    cancelText: 'Cancel',
                    onConfirm: async () => {
                      if (await saveNursing(false)) setFeedType(type);
                    },
                  });
                  return;
                }

                resetAll();
                setFeedType(type);
              }}
            />
          ))}
        </View>

        {feedType === 'Nursing' && (
          <>
            <View style={styles.totalWrap}>
              <Text style={styles.totalLabel}>Total Nursing Time</Text>
              {recovery?.failed && <Text>Timer backup unavailable. Keep the app open.</Text>}
              <Text style={styles.totalValue}>{formatClock(totalSecondsLive)}</Text>
            </View>

            <View style={styles.sideCirclesRow}>
              <SideCircle
                label="LEFT"
                seconds={sideSecondsLive.left}
                active={currentSide === 'LEFT'}
                running={running}
                paused={paused}
                onPress={() => onSideCirclePress('LEFT')}
              />
              <SideCircle
                label="RIGHT"
                seconds={sideSecondsLive.right}
                active={currentSide === 'RIGHT'}
                running={running}
                paused={paused}
                onPress={() => onSideCirclePress('RIGHT')}
              />
            </View>

            <Text style={styles.hintText}>
              {!running
                ? 'Tap a side circle to start nursing.'
                : paused
                  ? recovery?.recovered ? 'Interrupted. Check the restored times before saving or resuming.'
                    : 'Paused. Tap active side to resume, or other side to resume and switch.'
                  : 'Tap other side to switch. Tap active side to pause.'}
            </Text>

            <View style={styles.reminderSection}>
              <Text style={styles.label}>Switch side reminder</Text>
              <View style={styles.row}>
                {REMINDER_OPTIONS.map((min) => (
                  <Chip
                    key={min}
                    label={`${min}m`}
                    active={reminderMin === min && !isCustomReminder}
                    onPress={() => applyReminder(min)}
                  />
                ))}
                <Chip
                  label="Custom"
                  active={isCustomReminder}
                  onPress={() => {
                    setIsCustomReminder(true);
                    setReminderMin(null);
                  }}
                />
              </View>

              {isCustomReminder ? (
                <View style={styles.customReminderRow}>
                  <View style={styles.flex1}>
                    <AppInput
                      placeholder="Enter minutes"
                      keyboardType="number-pad"
                      value={customReminder}
                      onChangeText={setCustomReminder}
                    />
                  </View>
                  <TouchableOpacity style={styles.applyBtn} onPress={applyCustomReminder}>
                    <Text style={styles.applyText}>Apply</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>

            <AppInput
              label="Note (optional)"
              placeholder="Comfort feed / latch notes"
              value={note}
              onChangeText={setNote}
            />
          </>
        )}

        {feedType === 'Bottle' && (
          <>
            {/* Large Amount Display */}
            <View style={bottleStyles.displayContainer}>
              <Text style={bottleStyles.displayValue}>
                {amount || '0'}
              </Text>
              <Text style={bottleStyles.displayUnit}>ml</Text>
            </View>

            {/* Touch Slider */}
            <Text style={styles.label}>Slide to set amount</Text>
            <BottleSlider
              value={Number(amount) || 0}
              onChange={v => setAmount(String(v))}
            />

            {/* Custom Input */}
            <View style={bottleStyles.customInputWrap}>
              <AppInput
                label="Or type manually"
                placeholder="Enter ml"
                keyboardType="number-pad"
                value={amount}
                onChangeText={setAmount}
              />
            </View>

            <AppInput
              label="Note (optional)"
              placeholder="Formula / pumped milk"
              value={note}
              onChangeText={setNote}
            />
          </>
        )}

        {feedType === 'Other Food' && (
          <>
            <Text style={styles.label}>Add food (multiple)</Text>
            <View style={styles.selectedFoodBox}>
              {selectedFoods.length === 0 && customFoods.length === 0 ? (
                <Text style={styles.selectedPlaceholder}>No foods selected yet</Text>
              ) : (
                <View style={styles.selectedChipWrap}>
                  {[...selectedFoods, ...customFoods].map((food) => (
                    <View key={food} style={styles.selectedChip}>
                      <Text style={styles.selectedChipText}>{food}</Text>
                      <TouchableOpacity onPress={() => removeFood(food)}>
                        <Icon name="close" size={14} color={colors.whiteFF} />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </View>

            <View style={styles.customFoodRow}>
              <TextInput
                placeholder="Custom food (e.g. Khichdi)"
                placeholderTextColor={colors.grey71}
                value={foodName}
                onChangeText={setFoodName}
                style={styles.customFoodInput}
              />
              <TouchableOpacity style={styles.addCustomBtn} onPress={addCustomFood}>
                <Text style={styles.addCustomBtnText}>Add</Text>
              </TouchableOpacity>
            </View>

            <Text style={[styles.label, { marginTop: hp(4) }]}>Most popular foods</Text>
            <ScrollView
              horizontal
              style={styles.foodGridScroll}
              contentContainerStyle={styles.foodGrid}
              nestedScrollEnabled
              showsHorizontalScrollIndicator={false}
            >
              {foodPages.map((page, pageIndex) => (
                <View key={`food-page-${pageIndex}`} style={[styles.foodPage, { width: FOOD_PAGE_WIDTH }]}>
                  {page.map((food) => {
                    const active = selectedFoods.some((x) => x.toLowerCase() === food.label.toLowerCase());
                    return (
                      <TouchableOpacity
                        key={food.key}
                        style={styles.foodItem}
                        onPress={() => toggleFood(food.label)}
                      >
                        <FoodImage imageUrl={food.imageUrl} active={active} emoji={FOOD_EMOJI[food.key]} />
                        <Text style={styles.foodItemLabel}>{food.label}</Text>
                        <View style={[styles.foodAddBadge, active ? styles.foodAddBadgeActive : null]}>
                          <Icon
                            name={active ? 'check' : 'plus'}
                            size={12}
                            color={colors.whiteFF}
                          />
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))}
            </ScrollView>

            <AppInput
              label="Quantity (optional)"
              placeholder="2 spoons / 80 g / half bowl"
              value={quantity}
              onChangeText={setQuantity}
            />

            <AppInput
              label="Note (optional)"
              placeholder="Any reaction / mood / appetite"
              value={note}
              onChangeText={setNote}
            />
          </>
        )}

        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={() => {
              if (running && feedType === 'Nursing') {
                showAlert({
                  title: 'Discard this feed?', message: 'This will remove the unfinished session.',
                  isConfirmation: true, confirmText: 'Discard', cancelText: 'Keep running',
                  onConfirm: async () => {
                    if (await finishTimer(FeedingModule, API.feeding, sessionId, activeChild.id, true)) {
                      resetAll();
                      onClose();
                      onSave?.();
                    }
                  },
                });
                return;
              }
              resetAll();
              onClose();
            }}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.saveBtn}
            disabled={isSaving || !visible}
            onPress={saveFeed}
          >
            <Text style={styles.saveText}>
              {isSaving ? 'Saving feed...' : feedType === 'Nursing' && !running ? 'Start Nursing' : 'Save Feed'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SwipeableSheet>
  );
}

function SideCircle({ label, seconds, active, running, paused, onPress }) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      style={[styles.sideCircle, active ? styles.sideCircleActive : null]}
      onPress={onPress}
    >
      <Text style={[styles.sideLabel, active ? styles.sideLabelActive : null]}>{label}</Text>
      <Text style={[styles.sideTimer, active ? styles.sideTimerActive : null]}>{formatClock(seconds)}</Text>
      <Text style={[styles.sideState, active ? styles.sideStateActive : null]}>
        {!running ? 'Tap to start' : active ? (paused ? 'Paused' : 'Active') : 'Tap to switch'}
      </Text>
    </TouchableOpacity>
  );
}

function FoodImage({ imageUrl, active, emoji }) {
  const [hasError, setHasError] = useState(false);
  const [loaded, setLoaded] = useState(false);

  return (
    <View style={[styles.foodImageWrap, active ? styles.foodImageWrapActive : null]}>
      <View style={styles.foodImageFallback}>
        <Text style={styles.foodEmoji}>{emoji || '🍽️'}</Text>
      </View>
      {!hasError ? (
        <Image
          source={{ uri: imageUrl }}
          style={[styles.foodImage, !loaded ? styles.foodImageHidden : null]}
          onLoadStart={() => setLoaded(false)}
          onLoad={() => setLoaded(true)}
          onError={() => setHasError(true)}
        />
      ) : null}
    </View>
  );
}

const SLIDER_MARKS = [
  { ml: 30, icon: 'water', color: '#FB7185', size: hp(16) },
  { ml: 100, icon: 'water', color: '#38BDF8', size: hp(30) },
  { ml: 200, icon: 'water', color: '#3B82F6', size: hp(42) },
];

function BottleSlider({ value, onChange }) {
  const { colors } = useAppTheme();

  const MIN_ML = 0;
  const MAX_ML = 250;
  const STEP = 5;

  const [sliderWidth, setSliderWidth] = useState(0);

  // Approximate thumb radius so marks align with thumb center
  const THUMB_SIZE = 25;
  const TRACK_PADDING = THUMB_SIZE / 2;

  return (
    <View style={bottleStyles.sliderContainer}>
      <View
        style={bottleStyles.sliderTrackWrap}
        onLayout={(e) => {
          setSliderWidth(e.nativeEvent.layout.width);
        }}
      >
        {/* Marks */}
        <View style={bottleStyles.marksRow}>
          {sliderWidth > 0 &&
            SLIDER_MARKS.map((mark) => {
              const usableWidth = sliderWidth - TRACK_PADDING * 2;

              const left =
                TRACK_PADDING +
                (mark.ml / MAX_ML) * usableWidth;

              return (
                <View
                  key={mark.ml}
                  style={[
                    bottleStyles.mark,
                    {
                      left,
                      transform: [{ translateX: -20 }], // half of mark width
                    },
                  ]}
                >
                  <Icon
                    name={mark.icon}
                    size={mark.size}
                    color={mark.color}
                  />
                  <Text
                    style={[
                      bottleStyles.markLabel,
                      { color: mark.color },
                    ]}
                  >
                    {mark.ml}
                  </Text>
                </View>
              );
            })}
        </View>

        {/* Slider */}
        <Slider
          style={{
            width: '100%',
            height: hp(40),
            marginTop: hp(20)
          }}
          value={value}
          onValueChange={(v) =>
            onChange?.(Math.round(v / STEP) * STEP)
          }
          minimumValue={MIN_ML}
          maximumValue={MAX_ML}
          step={STEP}
          minimumTrackTintColor={colors.blueTheme}
          maximumTrackTintColor={colors.greyD1}
          thumbTintColor={colors.blueTheme}
          thumbSize={25}
        />
      </View>
    </View>
  );
}

function Chip({ label, active, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.chip, active ? styles.chipActive : null]}>
      <Text style={[styles.chipText, active ? styles.chipTextActive : null]}>{label}</Text>
    </TouchableOpacity>
  );
}

const bottleStyles = StyleSheet.create({
  displayContainer: {
    alignItems: 'center',
    marginBottom: hp(12),
    paddingVertical: hp(10),
  },
  displayValue: {
    fontSize: hp(48),
    fontFamily: fonts.type.bold,
    color: '#1E293B',
    lineHeight: hp(52),
  },
  displayUnit: {
    fontSize: fonts.size.font14,
    fontFamily: fonts.type.semiBold,
    color: '#94A3B8',
    marginTop: hp(-4),
  },
  customInputWrap: {
    marginBottom: hp(8),
  },
  sliderContainer: {
    marginBottom: hp(16),
    marginHorizontal: wp(16),
    marginTop: hp(15),
  },
  marksRow: {
    height: hp(40),
    position: 'relative',
    marginBottom: hp(2),
  },
  mark: {
    position: 'absolute',
    alignItems: 'center',
    transform: [{ translateX: -wp(9) }],
  },
  markLabel: {
    fontSize: fonts.size.font9,
    fontFamily: fonts.type.semiBold,
    marginTop: hp(1),
  },
  sliderTrackWrap: {
    paddingHorizontal: wp(2),
  },
});

const styles = StyleSheet.create({
  sheetScroll: {
    maxHeight: hp(700),
  },
  sheetContent: {
    padding: wp(20),
    paddingBottom: hp(120),
  },
  closeBtn: {
    position: 'absolute',
    right: wp(16),
    top: hp(0),
    zIndex: 10,
  },
  typeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: hp(14),
  },
  totalWrap: {
    alignItems: 'center',
    marginBottom: hp(12),
  },
  totalLabel: {
    fontSize: fonts.size.font12,
    color: colors.grey6A,
    fontFamily: fonts.type.medium,
  },
  totalValue: {
    marginTop: hp(4),
    fontSize: hp(34),
    color: colors.blueTheme,
    fontFamily: fonts.type.semiBold,
  },
  sideCirclesRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: hp(8),

  },
  sideCircle: {
    width: wp(145),
    height: wp(145),
    borderRadius: wp(145),
    borderWidth: 2,
    borderColor: colors.greyD1,
    backgroundColor: colors.whiteFF,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: wp(8),
  },
  sideCircleActive: {
    borderColor: colors.blueTheme,
    backgroundColor: '#EFF6FF',
  },
  sideLabel: {
    fontSize: fonts.size.font11,
    fontFamily: fonts.type.semiBold,
    color: colors.grey6A,
  },
  sideLabelActive: {
    color: colors.blueTheme,
  },
  sideTimer: {
    marginTop: hp(6),
    fontSize: hp(24),
    fontFamily: fonts.type.bold,
    color: colors.black07,
  },
  sideTimerActive: {
    color: colors.blueTheme,
  },
  sideState: {
    marginTop: hp(4),
    fontSize: fonts.size.font10,
    fontFamily: fonts.type.medium,
    color: colors.grey71,
    textAlign: 'center',
  },
  sideStateActive: {
    color: colors.blueTheme,
  },
  hintText: {
    marginVertical: hp(16),
    fontSize: fonts.size.font11,
    color: colors.grey6A,
    fontFamily: fonts.type.medium,
    textAlign: 'center',
  },
  reminderSection: {
    marginBottom: hp(8),
  },
  label: {
    fontSize: fonts.size.font12,
    fontFamily: fonts.type.semiBold,
    marginBottom: hp(6),
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: hp(8),
  },
  chip: {
    paddingHorizontal: wp(14),
    height: hp(34),
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.greyD1,
    marginRight: wp(8),
    marginBottom: hp(8),
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: colors.blueTheme,
    borderColor: colors.blueTheme,
  },
  chipText: {
    fontSize: fonts.size.font12,
    color: colors.grey6A,
  },
  chipTextActive: {
    color: colors.whiteFF,
    fontFamily: fonts.type.semiBold,
  },
  customReminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: hp(4),
    marginBottom: hp(8),
  },
  flex1: {
    flex: 1,
  },
  applyBtn: {
    marginLeft: wp(8),
    backgroundColor: colors.blueTheme,
    paddingHorizontal: wp(14),
    height: hp(42),
    borderRadius: 10,
    justifyContent: 'center',
  },
  applyText: {
    color: colors.whiteFF,
    fontFamily: fonts.type.semiBold,
  },
  selectedFoodBox: {
    borderWidth: 1,
    borderColor: colors.greyD1,
    borderRadius: 12,
    backgroundColor: colors.whiteFF,
    minHeight: hp(68),
    padding: hp(8),
    marginBottom: hp(10),
  },
  selectedPlaceholder: {
    color: colors.grey71,
    fontFamily: fonts.type.medium,
    fontSize: fonts.size.font12,
    marginTop: hp(6),
  },
  selectedChipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  selectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.blueTheme,
    borderRadius: 16,
    paddingHorizontal: wp(10),
    paddingVertical: hp(6),
    marginRight: wp(8),
    marginBottom: hp(8),
  },
  selectedChipText: {
    color: colors.whiteFF,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font12,
    marginRight: wp(6),
  },
  customFoodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(10),
  },
  customFoodInput: {
    flex: 1,
    height: hp(42),
    borderWidth: 1,
    borderColor: colors.greyD1,
    borderRadius: 10,
    paddingHorizontal: wp(12),
    fontSize: fonts.size.font13,
    color: colors.black07,
    backgroundColor: colors.whiteFF,
  },
  addCustomBtn: {
    marginLeft: wp(8),
    height: hp(42),
    borderRadius: 10,
    paddingHorizontal: wp(14),
    justifyContent: 'center',
    backgroundColor: colors.blueTheme,
  },
  addCustomBtnText: {
    color: colors.whiteFF,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font12,
  },
  foodGridScroll: {
    maxHeight: hp(320),
    marginBottom: hp(10),
  },
  foodGrid: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingBottom: hp(4),
    paddingRight: wp(12),
  },
  foodPage: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignContent: 'flex-start',
    marginRight: wp(8),
  },
  foodItem: {
    width: '25%',
    alignItems: 'center',
    marginBottom: hp(12),
    position: 'relative',
  },
  foodImageWrap: {
    width: wp(68),
    height: wp(68),
    borderRadius: wp(68),
    borderWidth: 2,
    borderColor: colors.greyD1,
    overflow: 'hidden',
    backgroundColor: colors.whiteFF,
  },
  foodImageWrapActive: {
    borderColor: colors.blueTheme,
  },
  foodImage: {
    ...StyleSheet.absoluteFillObject,
  },
  foodImageHidden: {
    opacity: 0,
  },
  foodImageFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EEF6FF',
  },
  foodEmoji: {
    fontSize: hp(30),
  },
  foodItemLabel: {
    marginTop: hp(5),
    fontSize: fonts.size.font11,
    fontFamily: fonts.type.medium,
    color: colors.black07,
    textAlign: 'center',
  },
  foodAddBadge: {
    position: 'absolute',
    right: wp(2),
    top: hp(0),
    width: hp(18),
    height: hp(18),
    borderRadius: hp(9),
    backgroundColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.whiteFF,
  },
  foodAddBadgeActive: {
    backgroundColor: '#06B6D4',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: hp(18),
  },
  cancelBtn: {
    flex: 1,
    marginRight: wp(12),
    height: hp(48),
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelText: {
    fontSize: fonts.size.font14,
    color: colors.redCancel,
    fontFamily: fonts.type.bold,
  },
  saveBtn: {
    flex: 2,
    height: hp(48),
    backgroundColor: colors.blueTheme,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.blueTheme,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 6,
  },
  saveText: {
    fontSize: fonts.size.font14,
    color: colors.whiteFF,
    fontFamily: fonts.type.bold,
  },
  mark: {
    position: 'absolute',
    width: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },

  marksRow: {
    position: 'absolute',
    width: '100%',
    top: -hp(50), // adjust if needed
  },

  sliderTrackWrap: {
    width: '100%',
    justifyContent: 'center',
  },
});