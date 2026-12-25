import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  SectionList,
  Modal,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  ScrollView,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';


import { AuthContext } from '../../context/AuthContext';
import AppInput from '../../components/Common/AppInput';
import { deleteRecords } from '../../utils/deleteRecords';
import API from '../../api';
import moment from 'moment';
import AppDatePicker from '../../components/Common/AppDatePicker';
import { hp, wp } from '../../components/Common/HeightWidthRation';
import VaccineCard from '../../components/Common/VaccineCard';
import { CustomActions } from '../../components/Common/customActions';
import fonts from '../../theme/fonts';
import { showAlert } from '../../context/AlertContext';
import DraggableFab from '../../components/DraggableFab';
import CardSkeleton from '../../components/Common/CardSkeleton';
import { getActivePalette, useAppTheme, useThemedStyles } from '../../context/AppThemeContext';
import eventBus from '../../utils/eventBus';
import { canEditChildData } from '../../utils/childPermissions';


export default function VaccinesScreen() {
  const { activeChild } = useContext(AuthContext);
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const childId = activeChild?.id;
  const canEditCurrentChild = canEditChildData(activeChild);

  const [vaccines, setVaccines] = useState([]);
  const [loading, setLoading] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [editingId, setEditingId] = useState(null);

  const [actionsVisible, setActionsVisible] = useState(false);
  const [selectedVaccine, setSelectedVaccine] = useState(null);
  const [searchText, setSearchText] = useState('');
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

  const [catalogItems, setCatalogItems] = useState([]);
  const [catalogDisclaimer, setCatalogDisclaimer] = useState('');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [recommendedCatalog, setRecommendedCatalog] = useState([]);

  const filteredVaccines = vaccines.filter(v => {
    if (!searchText.trim()) return true;
    const q = searchText.trim().toLowerCase();
    return [v.name, v.notes, v.status]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  /* ---------------- FETCH ---------------- */
  const fetchVaccines = useCallback(async () => {
    if (!childId) return;

    setLoading(true);
    try {
      const res = await API.vaccine.get(childId);
      if (res.success) {
        const list = Array.isArray(res.data) ? res.data : [];
        setVaccines(list);
      } else {
        showAlert({ title: 'Error', message: res.error || 'Failed to fetch vaccines' });
      }
    } catch (e) {
      showAlert({ title: 'Error', message: 'Something went wrong while fetching vaccines' });
    } finally {
      setLoading(false);
    }
  }, [childId]);

  useEffect(() => {
    fetchVaccines();
  }, [fetchVaccines]);

  useEffect(() => {
    const onChildSync = (payload) => {
      const eventChildId = Number(payload?.childId);
      if (!childId || eventChildId !== Number(childId)) return;
      fetchVaccines();
    };

    eventBus.on('CHILD_SYNC', onChildSync);
    return () => eventBus.off('CHILD_SYNC', onChildSync);
  }, [childId, fetchVaccines]);

  useEffect(() => {
    if (!childId) return;

    const fetchRecommendedCatalog = async () => {
      try {
        const res = await API.vaccine.catalog(childId, '');
        if (res.success) {
          setRecommendedCatalog(Array.isArray(res.data?.data) ? res.data.data : []);
          setCatalogDisclaimer(res.data?.meta?.disclaimer || '');
        }
      } catch (e) {
      }
    };

    fetchRecommendedCatalog();
  }, [childId]);

  useEffect(() => {
    if (!modalVisible || editingId || !childId) return;

    let current = true;
    const timer = setTimeout(async () => {
      setCatalogLoading(true);
      try {
        const res = await API.vaccine.catalog(childId, catalogSearch);
        if (current && res.success) {
          setCatalogItems(Array.isArray(res.data?.data) ? res.data.data : []);
          setCatalogDisclaimer(res.data?.meta?.disclaimer || '');
        }
      } finally {
        if (current) setCatalogLoading(false);
      }
    }, 250);

    return () => { current = false; clearTimeout(timer); };
  }, [modalVisible, editingId, childId, catalogSearch]);

  /* ---------------- GROUPING ---------------- */
  const today = moment().format('YYYY-MM-DD');
  const pending = filteredVaccines.filter(v => v.status === 'PENDING');
  const sections = [
    { title: 'Upcoming', data: pending.filter(v => v.dueDate.slice(0, 10) >= today) },
    { title: 'Overdue', data: pending.filter(v => v.dueDate.slice(0, 10) < today) },
    { title: 'Skipped', data: filteredVaccines.filter(v => v.status === 'SKIPPED') },
    { title: 'Taken', data: filteredVaccines.filter(v => v.status === 'TAKEN') },
  ].filter(s => s.data.length > 0);

  const recommendedToAdd = useMemo(() => {
    const existingNames = new Set(
      vaccines.map(v => String(v.name || '').trim().toLowerCase())
    );

    return (recommendedCatalog || [])
      .filter(item => !existingNames.has(String(item.name || '').trim().toLowerCase()))
      .slice(0, 1);
  }, [recommendedCatalog, vaccines]);

  const closeForm = () => {
    setEditingId(null);
    setName('');
    setDueDate('');
    setNotes('');
    setCatalogSearch('');
    setCatalogItems([]);
    setCatalogLoading(false);
    setModalVisible(false);
  };

  const openQuickAdd = (item) => {
    if (!canEditCurrentChild) return;
    setEditingId(null);
    setName(item?.name || '');
    setDueDate(item?.dueDate || '');
    setNotes(item?.description || '');
    setCatalogSearch(item?.name || '');
    setModalVisible(true);
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]
    );
  };

  const startSelection = (item) => {
    if (!canEditCurrentChild) return;
    setSelectionMode(true);
    setSelectedIds([item.id]);
  };

  const cancelSelection = () => {
    setSelectionMode(false);
    setSelectedIds([]);
  };

  const removeRows = async ids => {
    const { removed, failed } = await deleteRecords(ids, API.vaccine.delete);
    setVaccines(rows => rows.filter(row => !removed.includes(row.id)));
    if (failed.length) {
      if (selectionMode) setSelectedIds(failed);
      showAlert({ title: 'Delete failed', message: failed.length + ' record(s) could not be removed. Please retry.' });
    } else {
      cancelSelection();
    }
  };

  const deleteSelectedVaccines = async () => {
    if (!selectedIds.length) return;

    showAlert({
      title: 'Delete selected vaccines?',
      message: `${selectedIds.length} vaccine record(s) will be deleted.`,
      isConfirmation: true,
      confirmText: 'Delete',
      onConfirm: () => removeRows(selectedIds),
    });
  };

  /* ---------------- ACTIONS ---------------- */
  const openEdit = () => {
    if (!canEditCurrentChild) return;
    if (!selectedVaccine) return;

    setEditingId(selectedVaccine.id);
    setName(selectedVaccine.name);
    setNotes(selectedVaccine.notes || '');
    setDueDate(selectedVaccine.dueDate.slice(0, 10));
    setActionsVisible(false);
    setModalVisible(true);
  };

  const markTaken = async () => {
    if (!canEditCurrentChild) return;
    try {
      const res = await API.vaccine.markTaken(selectedVaccine.id);
      if (res.success) {
        setActionsVisible(false);
        fetchVaccines();
      } else {
        showAlert({ title: 'Error', message: res.error || 'Failed to update vaccine' });
      }
    } catch (e) {
      showAlert({ title: 'Error', message: 'Something went wrong' });
    }
  };

  const deleteVaccine = async () => {
    if (!canEditCurrentChild) return;
    showAlert({
      title: 'Delete Vaccine?',
      message: 'This will permanently remove this record.',
      isConfirmation: true,
      confirmText: 'Delete',
      onConfirm: async () => {
        try {
          const res = await API.vaccine.delete(selectedVaccine.id);
          if (res.success) {
            setActionsVisible(false);
            fetchVaccines();
          } else {
            showAlert({ title: 'Error', message: res.error || 'Failed to delete vaccine' });
          }
        } catch (e) {
          showAlert({ title: 'Error', message: 'Something went wrong' });
        }
      },
    });
  };

  /* ---------------- SAVE ---------------- */
  const onSave = async () => {
    if (!canEditCurrentChild) return;
    if (!childId) {
      showAlert({ title: 'Error', message: 'Please select a child first.' });
      return;
    }

    if (!name.trim() || !moment(dueDate, 'YYYY-MM-DD', true).isValid()) {
      showAlert({ title: 'Validation', message: 'Name and Due Date are required' });
      return;
    }

    try {
      const payload = {
        childId,
        name,
        dueDate: moment(dueDate).format('YYYY-MM-DD'),
        notes,
      };

      let res;
      if (editingId) {
        res = await API.vaccine.update(editingId, payload);
      } else {
        res = await API.vaccine.add(payload);
      }

      if (res.success) {
        closeForm();
        fetchVaccines();
      } else {
        showAlert({ title: 'Error', message: res.error || 'Failed to save vaccine' });
      }
    } catch (e) {
      showAlert({ title: 'Error', message: 'Something went wrong' });
    }
  };

  if (!activeChild) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ fontFamily: fonts.type.semiBold, fontSize: fonts.size.font20, textAlign: 'center', color: colors.grey4A }}>No Data Available</Text>
      </View>
    );
  }

  const getSectionTitleStyle = (title) => {
    let color = colors.blueTheme;
    if (title === 'Upcoming') color = colors.blueTheme;
    if (title === 'Overdue') color = colors.redC1;
    if (title === 'Taken') color = colors.green;
    return { color, ...styles.sectionTitle };
  };

  return (
    <View style={styles.container}>
      {canEditCurrentChild ? (
        <DraggableFab
          onPress={() => setModalVisible(true)}
          topInset={hp(90)}
          bottomInset={hp(95)}
        />
      ) : null}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {selectionMode ? `${selectedIds.length} selected` : 'Vaccines'}
        </Text>
        {selectionMode && canEditCurrentChild ? (
          <View style={styles.selectionActions}>
            <TouchableOpacity style={styles.selectionDeleteBtn} onPress={deleteSelectedVaccines}>
              <Text style={styles.selectionDeleteText}>Delete</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.selectionCancelBtn} onPress={cancelSelection}>
              <Text style={styles.selectionCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      <AppInput
        placeholder="Search your vaccines"
        label="Search"
        value={searchText}
        onChangeText={setSearchText}
      />

      {loading && vaccines.length === 0 ? (
        <View>
          {[1, 2, 3].map(i => <CardSkeleton key={i} />)}
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item, index) => String(item?.id ?? item?._id ?? index)}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            recommendedToAdd.length ? (
              <LinearGradient
                colors={['#EFF6FF', '#E0E7FF']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.recommendedCard}
              >
                <Text style={styles.recommendedTitle}>Recommended Vaccine</Text>
                <Text style={styles.recommendedHint}>Based on {activeChild?.name}'s age</Text>
                {!!catalogDisclaimer && <Text style={styles.catalogDisclaimer}>{catalogDisclaimer}</Text>}

                {recommendedToAdd.map(item => (
                  <View key={item.code} style={styles.recommendedRow}>
                    <View style={styles.recommendedInfo}>
                      <Text style={styles.recommendedName}>{item.name}</Text>
                      <Text style={styles.recommendedMeta}>
                        {item.recommendedAgeLabel} · {getDueLabel(item.daysUntilDue)}
                      </Text>
                    </View>
                    {canEditCurrentChild ? (
                      <TouchableOpacity
                        style={styles.recommendedAddBtn}
                        onPress={() => openQuickAdd(item)}
                      >
                        <Text style={styles.recommendedAddText}>Add</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                ))}
              </LinearGradient>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No Vaccines yet</Text>
            </View>
          }
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={fetchVaccines}
              colors={[colors.blueTheme]}
            />
          }
          renderSectionHeader={({ section }) => (
            <Text style={getSectionTitleStyle(section.title)}>{section.title}</Text>
          )}
          renderItem={({ item }) => (
            <VaccineCard
              item={item}
              selectable={selectionMode}
              selected={selectedIds.includes(item.id)}
              onPress={() => {
                if (selectionMode && canEditCurrentChild) {
                  toggleSelect(item.id);
                } else {
                  if (!canEditCurrentChild) return;
                  setSelectedVaccine(item);
                  setActionsVisible(true);
                }
              }}
              onLongPress={() => {
                if (!canEditCurrentChild) return;
                if (selectionMode) {
                  toggleSelect(item.id);
                } else {
                  startSelection(item);
                }
              }}
            />
          )}
        />
      )}

      <AppModal
        visible={canEditCurrentChild && modalVisible}
        editingId={editingId}
        name={name}
        dueDate={dueDate}
        notes={notes}
        catalogSearch={catalogSearch}
        setCatalogSearch={setCatalogSearch}
        catalogItems={catalogItems}
        catalogLoading={catalogLoading}
        setName={setName}
        setDueDate={setDueDate}
        setNotes={setNotes}
        onSave={onSave}
        onCancel={closeForm}
      />

      {/* ACTION SHEET */}
      {canEditCurrentChild ? (
        <CustomActions
          visible={actionsVisible}
          title="Vaccine Actions"
          options={[
            selectedVaccine?.status !== 'TAKEN' && {
              label: 'Mark as Taken',
              onPress: markTaken,
            },
            {
              label: 'Edit',
              onPress: openEdit,
            },
            {
              label: 'Delete',
              destructive: true,
              onPress: deleteVaccine,
            },
          ].filter(Boolean)}
          onCancel={() => {
            setActionsVisible(false);
            setSelectedVaccine(null);
          }}
        />
      ) : null}
    </View>
  );
}

function getDueLabel(daysUntilDue) {
  if (daysUntilDue > 1) return `Upcoming in ${daysUntilDue} days`;
  if (daysUntilDue === 1) return 'Upcoming tomorrow';
  if (daysUntilDue === 0) return 'Due today';
  return `Overdue by ${Math.abs(daysUntilDue)} days`;
}

function getDueTone(daysUntilDue) {
  const palette = getActivePalette();
  if (daysUntilDue > 1) return { color: palette.blueTheme };
  if (daysUntilDue === 1) return { color: '#0284C7' };
  if (daysUntilDue === 0) return { color: '#F59E0B' };
  return { color: palette.redCancel };
}

/* ---------------- MODAL COMPONENT ---------------- */
function AppModal({
  visible,
  editingId,
  name,
  dueDate,
  notes,
  catalogSearch,
  setCatalogSearch,
  catalogItems,
  catalogLoading,
  setName,
  setDueDate,
  setNotes,
  onSave,
  onCancel,
}) {
  const modalStyles = useThemedStyles(createModalStyles);

  return (
    <Modal visible={visible} onRequestClose={onCancel} transparent animationType="fade">
      <View style={modalStyles.overlay}>
        <View style={modalStyles.modal}>
          <Text style={modalStyles.title}>
            {editingId ? 'Edit Vaccine' : 'Add Vaccine'}
          </Text>

          <AppInput
            placeholder="Polio"
            label="Vaccine Name"
            value={name}
            onChangeText={setName}
          />

          {!editingId ? (
            <View style={modalStyles.catalogWrap}>
              <AppInput
                placeholder="Search recommended vaccine list"
                label="Pick from Recommended List"
                value={catalogSearch}
                onChangeText={setCatalogSearch}
              />

              <ScrollView
                style={modalStyles.catalogList}
                keyboardShouldPersistTaps="handled"
                nestedScrollEnabled
              >
                {catalogLoading ? (
                  <Text style={modalStyles.catalogHint}>Loading suggestions...</Text>
                ) : catalogItems.length ? (
                  catalogItems.slice(0, 20).map(item => (
                    <TouchableOpacity
                      key={item.code}
                      style={modalStyles.catalogItem}
                      onPress={() => {
                        setName(item.name || '');
                        setDueDate(item.dueDate || '');
                        if (!notes) {
                          setNotes(item.description || '');
                        }
                      }}
                    >
                      <Text style={modalStyles.catalogName}>{item.name}</Text>
                      <Text style={modalStyles.catalogMeta}>
                        {item.recommendedAgeLabel} · {moment(item.dueDate).format('DD MMM YYYY')}
                      </Text>
                      <Text
                        style={[
                          modalStyles.catalogStatus,
                          { color: getDueTone(item.daysUntilDue).color },
                        ]}
                      >
                        {getDueLabel(item.daysUntilDue)}
                      </Text>
                    </TouchableOpacity>
                  ))
                ) : (
                  <Text style={modalStyles.catalogHint}>No suggestions found</Text>
                )}
              </ScrollView>
            </View>
          ) : null}

          <AppDatePicker
            label="Due Date"
            value={dueDate}
            onChange={setDueDate}
            mode="CALENDAR"
          />

          <AppInput
            placeholder="Hospital visit 10 mins before"
            label="Notes"
            value={notes}
            onChangeText={setNotes}
          />

          <View style={modalStyles.footer}>
            <TouchableOpacity style={modalStyles.cancelBtn} onPress={onCancel}>
              <Text style={modalStyles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={modalStyles.saveBtn} onPress={onSave}>
              <Text style={modalStyles.saveText}>Save Vaccine</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/* ---------------- STYLES ---------------- */

const createStyles = (colors) => StyleSheet.create({
  container: {
    flex: 1,
    padding: hp(15),
    backgroundColor: colors.backgroundF5F7,
  },

  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: hp(10),
    alignItems: 'center',
  },

  headerTitle: {
    fontSize: fonts.size.font20,
    fontFamily: fonts.type.semiBold,
    color: colors.black07,
  },
  selectionActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectionDeleteBtn: {
    backgroundColor: colors.redCancel,
    borderRadius: hp(12),
    paddingHorizontal: wp(10),
    paddingVertical: hp(6),
    marginRight: wp(8),
  },
  selectionDeleteText: {
    color: colors.whiteFF,
    fontSize: fonts.size.font12,
    fontFamily: fonts.type.semiBold,
  },
  selectionCancelBtn: {
    borderRadius: hp(12),
    paddingHorizontal: wp(10),
    paddingVertical: hp(6),
    borderWidth: 1,
    borderColor: colors.slate300,
    backgroundColor: colors.whiteFF,
  },
  selectionCancelText: {
    color: colors.slate700,
    fontSize: fonts.size.font12,
    fontFamily: fonts.type.medium,
  },

  sectionTitle: {
    fontSize: fonts.size.font16,
    fontFamily: fonts.type.semiBold,
    marginVertical: hp(10),
  },
  listContent: {
    paddingBottom: hp(20),
    flexGrow: 1,
  },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: hp(40) },
  emptyText: { marginBottom: hp(20), color: colors.grey71, fontSize: fonts.size.font16, fontFamily: fonts.type.semiBold },

  recommendedCard: {
    borderRadius: hp(14),
    padding: hp(12),
    marginBottom: hp(10),
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },

  recommendedTitle: {
    fontSize: fonts.size.font14,
    fontFamily: fonts.type.semiBold,
    color: colors.slate900,
  },

  recommendedHint: {
    fontSize: fonts.size.font11,
    fontFamily: fonts.type.regular,
    color: colors.slate600,
    marginTop: hp(2),
    marginBottom: hp(8),
  },
  catalogDisclaimer: {
    fontSize: fonts.size.font10,
    color: colors.grey6A,
    marginBottom: hp(8),
    lineHeight: hp(14),
  },

  recommendedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: hp(8),
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
  },

  recommendedInfo: {
    flex: 1,
    paddingRight: wp(8),
  },

  recommendedName: {
    fontSize: fonts.size.font13,
    fontFamily: fonts.type.semiBold,
    color: colors.slate900,
  },

  recommendedMeta: {
    marginTop: hp(2),
    fontSize: fonts.size.font11,
    fontFamily: fonts.type.regular,
    color: colors.slate700,
  },

  recommendedAddBtn: {
    height: hp(30),
    minWidth: wp(54),
    borderRadius: hp(14),
    paddingHorizontal: wp(10),
    backgroundColor: colors.blueTheme,
    justifyContent: 'center',
    alignItems: 'center',
  },

  recommendedAddText: {
    fontSize: fonts.size.font12,
    fontFamily: fonts.type.semiBold,
    color: colors.whiteFF,
  },

});

const createModalStyles = (colors) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: hp(15),
  },

  modal: {
    backgroundColor: colors.whiteFF,
    borderRadius: 10,
    padding: hp(15),
  },

  title: {
    fontSize: fonts.size.font16,
    fontFamily: fonts.type.semiBold,
    color: colors.black07,
    marginBottom: hp(10),
  },

  catalogWrap: {
    marginBottom: hp(4),
  },

  catalogList: {
    maxHeight: hp(150),
    borderWidth: 1,
    borderColor: colors.greyD1,
    borderRadius: 10,
    backgroundColor: colors.whiteFF,
    paddingHorizontal: wp(8),
    paddingVertical: hp(4),
    marginBottom: hp(8),
  },

  catalogItem: {
    paddingVertical: hp(8),
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
  },

  catalogName: {
    fontSize: fonts.size.font13,
    fontFamily: fonts.type.semiBold,
    color: colors.slate900,
  },

  catalogMeta: {
    fontSize: fonts.size.font11,
    fontFamily: fonts.type.regular,
    color: colors.slate600,
    marginTop: hp(2),
  },
  catalogStatus: {
    fontSize: fonts.size.font11,
    fontFamily: fonts.type.semiBold,
    marginTop: hp(2),
  },

  catalogHint: {
    paddingVertical: hp(10),
    fontSize: fonts.size.font12,
    fontFamily: fonts.type.medium,
    color: colors.grey71,
    textAlign: 'center',
  },

  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: hp(20),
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

});
