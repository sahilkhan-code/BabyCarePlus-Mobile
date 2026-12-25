import React, { useCallback, useContext, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  ScrollView,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  StyleSheet,
  TextInput,
  Image,
  RefreshControl,
  Switch,
} from 'react-native';


import { canEditChildData } from '../../utils/childPermissions';
import { AuthContext } from '../../context/AuthContext';
import { deleteRecords } from '../../utils/deleteRecords';
import API from '../../api';
import eventBus from '../../utils/eventBus';
import AppInput from '../../components/Common/AppInput';
import { hp, wp } from '../../components/Common/HeightWidthRation';
import { CustomActions } from '../../components/Common/customActions';
import { showAlert } from '../../context/AlertContext';
import fonts from '../../theme/fonts';
import images from '../../utils/images';
import DraggableFab from '../../components/DraggableFab';
import CardSkeleton from '../../components/Common/CardSkeleton';
import { useAppTheme, useThemedStyles } from '../../context/AppThemeContext';


export default function NotesScreen() {
  const { activeChild, user } = useContext(AuthContext);
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const modalStyles = useThemedStyles(createModalStyles);
  const readStyles = useThemedStyles(createReadStyles);

  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isShared, setIsShared] = useState(false);

  const [mode, setMode] = useState('ADD'); // ADD | VIEW | EDIT
  const [editingId, setEditingId] = useState(null);

  const [actionsVisible, setActionsVisible] = useState(false);
  const [selectedNote, setSelectedNote] = useState(null);
  const [readVisible, setReadVisible] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

  /* ---------------- FETCH NOTES ---------------- */
  const fetchNotes = useCallback(async () => {
    setLoading(true);
    try {
      const scopedRes = await API.notes.get(activeChild?.id || null);
      if (scopedRes.success) {
        setNotes(scopedRes.data || []);
      } else {
        showAlert({ title: 'Error', message: scopedRes.error || 'Failed to fetch notes' });
      }
    } catch (e) {
      showAlert({ title: 'Error', message: 'Something went wrong' });
    } finally {
      setLoading(false);
    }
  }, [activeChild?.id]);

  useEffect(() => {
    fetchNotes();
    eventBus.on('OFFLINE_SYNCED', fetchNotes);
    return () => eventBus.off('OFFLINE_SYNCED', fetchNotes);
  }, [fetchNotes]);

  /* ---------------- ADD / EDIT NOTE ---------------- */
  const onSave = async () => {
    if (!title.trim() || !content.trim()) {
      showAlert({ title: 'Validation', message: 'Title and content are required' });
      return;
    }

    if (title.trim().length > 120 || content.trim().length > 5000) {
      showAlert({ title: 'Note too long', message: 'Use up to 120 characters for the title and 5000 for the content.' });
      return;
    }
    try {
      let res;
      if (mode === 'EDIT' && editingId) {
        res = await API.notes.update(editingId, { title, content, isShared });
      } else {
        res = await API.notes.add({
          title,
          content,
          childId: activeChild?.id || null,
          isShared: Boolean(activeChild?.id) && isShared,
        });
      }

      if (res.success || res.queued) {
        resetModal();
        if (!res.queued) fetchNotes();
      } else {
        showAlert({ title: 'Error', message: res.error || 'Failed to save note' });
      }
    } catch (e) {
      showAlert({ title: 'Error', message: 'Something went wrong while saving' });
    }
  };

  /* ---------------- DELETE NOTE ---------------- */
  const confirmDelete = (id) => {
    showAlert({
      title: 'Delete Note',
      message: 'Are you sure you want to delete this note?',
      isConfirmation: true,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      onConfirm: () => removeRows([id]),
    });
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const startSelection = (item) => {
    setSelectionMode(true);
    setSelectedIds([item.id]);
  };

  const cancelSelection = () => {
    setSelectionMode(false);
    setSelectedIds([]);
  };

  const removeRows = async ids => {
    const { removed, failed } = await deleteRecords(ids, API.notes.delete);
    setNotes(rows => rows.filter(row => !removed.includes(row.id)));
    if (failed.length) {
      if (selectionMode) setSelectedIds(failed);
      showAlert({ title: 'Delete failed', message: failed.length + ' record(s) could not be removed. Please retry.' });
    } else {
      cancelSelection();
    }
  };

  const deleteSelectedNotes = () => {
    if (!selectedIds.length) return;

    showAlert({
      title: 'Delete Notes',
      message: `Delete ${selectedIds.length} selected note(s)?`,
      isConfirmation: true,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      onConfirm: () => removeRows(selectedIds),
    });
  };

  /* ---------------- RESET MODAL ---------------- */
  const resetModal = () => {
    setTitle('');
    setContent('');
    setIsShared(false);
    setEditingId(null);
    setSelectedNote(null);
    setMode('ADD');
    setModalVisible(false);
  };

  return (
    <View style={styles.container}>
      <DraggableFab
        onPress={() => {
          setMode('ADD');
          resetModal();
          setModalVisible(true);
        }}
        topInset={hp(90)}
        bottomInset={hp(95)}
      />
      {/* HEADER */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {selectionMode ? `${selectedIds.length} selected` : 'All Notes'}
        </Text>
        {selectionMode ? (
          <View style={styles.selectionActions}>
            <TouchableOpacity style={styles.selectionDeleteBtn} onPress={deleteSelectedNotes}>
              <Text style={styles.selectionDeleteText}>Delete</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.selectionCancelBtn} onPress={cancelSelection}>
              <Text style={styles.selectionCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {/* EMPTY STATE */}
      {!loading && notes.length === 0 && (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No notes yet</Text>
        </View>
      )}

      {/* NOTES LIST */}
      {loading && notes.length === 0 ? (
        <View>
          {[1, 2, 3].map(i => <CardSkeleton key={i} />)}
        </View>
      ) : notes.length > 0 ? (
        <FlatList
          data={notes}
          keyExtractor={(item) => item.id.toString()}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={fetchNotes}
              colors={[colors.blueTheme]}
            />
          }
          renderItem={({ item }) => (

            <TouchableOpacity
              activeOpacity={0.85}
              delayLongPress={300}
              onPress={() => {
                if (selectionMode) {
                  if (item.userId === user?.id) toggleSelect(item.id);
                } else {
                  setTitle(item.title);
                  setContent(item.content);
                  setIsShared(Boolean(item.isShared));
                  setReadVisible(true);
                }
              }}
              onLongPress={() => {
                if (selectionMode) {
                  if (item.userId === user?.id) toggleSelect(item.id);
                } else {
                  if (item.userId === user?.id) startSelection(item);
                }
              }}
              style={[
                styles.noteCard,
                selectionMode && selectedIds.includes(item.id) ? styles.noteCardSelected : null,
              ]}
            >
              {selectionMode ? (
                <View style={styles.checkWrap}>
                  <Text style={styles.checkMark}>{selectedIds.includes(item.id) ? '✓' : ''}</Text>
                </View>
              ) : null}
              <View style={styles.noteMetaRow}>
                <Text style={styles.noteMetaText}>
                  {item.isShared ? `Shared with ${item.child?.name || 'caregivers'}` : 'Private note'}
                </Text>
                {!selectionMode && item.userId === user?.id ? (
                  <TouchableOpacity accessibilityRole="button" accessibilityLabel="Note actions"
                    onPress={() => { setSelectedNote(item); setActionsVisible(true); }}>
                    <Text style={styles.noteMetaText}>Actions</Text>
                  </TouchableOpacity>
                ) : null}
                {item.userId !== user?.id ? (
                  <Text style={styles.noteMetaText}>By {item.user?.name || 'Caregiver'}</Text>
                ) : null}
              </View>
              <Text style={styles.noteTitle}>{item.title}</Text>
              <Text numberOfLines={3} style={styles.noteContent}>
                {item.content}
              </Text>
            </TouchableOpacity>
          )}
        />
      ) : null}


      {loading && notes.length > 0 && <ActivityIndicator />}

      {/* ---------------- ADD / EDIT MODAL ---------------- */}
      <Modal visible={modalVisible} onRequestClose={resetModal} transparent animationType="fade">
        <View style={modalStyles.overlay}>
          <View style={modalStyles.modal}>
            <Text style={modalStyles.title}>
              {mode === 'VIEW'
                ? 'Note'
                : mode === 'EDIT'
                  ? 'Edit Note'
                  : 'Add Note'}
            </Text>

            <AppInput
              placeholder="Title"
              value={title}
              onChangeText={setTitle}
              editable={mode !== 'VIEW'}
            />

            <TextInput
              placeholder="Note content"
              placeholderTextColor={colors.grey71}
              value={content}
              onChangeText={setContent}
              multiline
              editable={mode !== 'VIEW'}
              style={styles.noteContentInput}
            />

            {activeChild?.id && canEditChildData(activeChild) && (mode !== 'EDIT' || selectedNote?.childId === activeChild.id) ? (
              <View style={styles.shareRow}>
                <View style={styles.shareCopy}>
                  <Text style={styles.shareTitle}>Share with caregivers</Text>
                  <Text style={styles.shareHint}>
                    Shared notes are visible to caregivers for {activeChild?.name || 'this child'}.
                  </Text>
                </View>
                <Switch
                  value={isShared}
                  onValueChange={setIsShared}
                  trackColor={{ false: colors.greyD1, true: colors.blueTheme }}
                  thumbColor={isShared ? colors.blueTheme : colors.whiteFF}
                />
              </View>
            ) : null}

            <View style={modalStyles.footer}>
              <TouchableOpacity style={modalStyles.cancelBtn} onPress={resetModal}>
                <Text style={modalStyles.cancelText}>{mode === 'VIEW' ? 'Close' : 'Cancel'}</Text>
              </TouchableOpacity>

              {mode !== 'VIEW' && (
                <TouchableOpacity style={modalStyles.saveBtn} onPress={onSave}>
                  <Text style={modalStyles.saveText}>Save Note</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* ---------------- READ MODAL ---------------- */}
      <Modal visible={readVisible} animationType="slide" onRequestClose={() => setReadVisible(false)}>
        <View style={readStyles.container}>
          <View style={readStyles.header}>
            <Text style={readStyles.headerReadTitle}> Read Note </Text>
            <TouchableOpacity onPress={() => setReadVisible(false)}>
              <Image source={images.closeWhite} style={readStyles.closeIcon} resizeMode='contain' />
            </TouchableOpacity>
          </View>

          <View style={readStyles.titleContainer}>
            <Text style={readStyles.readTitle} numberOfLines={2}>
              {title}
            </Text>
            <Text style={readStyles.readMeta}>{isShared ? 'Shared note' : 'Private note'}</Text>
          </View>

          <ScrollView contentContainerStyle={readStyles.contentContainer}>
            <Text style={readStyles.readContent}>{content}</Text>
          </ScrollView>
        </View>
      </Modal>

      {/* ---------------- ACTION SHEET ---------------- */}
      <CustomActions
        visible={actionsVisible}
        title="Note Actions"
        onCancel={() => {
          setActionsVisible(false);
          setSelectedNote(null);
        }}
        options={[
          {
            label: 'Edit',
            onPress: () => {
              setActionsVisible(false);
              setEditingId(selectedNote.id);
              setTitle(selectedNote.title);
              setContent(selectedNote.content);
              setIsShared(Boolean(selectedNote.isShared));
              setMode('EDIT');
              setModalVisible(true);
            },
          },
          {
            label: 'Delete',
            destructive: true,
            onPress: () => {
              setActionsVisible(false);
              confirmDelete(selectedNote.id);
            },
          },
        ]}
      />
    </View>
  );
}

/* ---------------- STYLES ---------------- */

const createStyles = (colors) => StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: colors.backgroundF5F7,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(20),
  },

  headerTitle: {
    fontSize: fonts.size.font18,
    fontFamily: fonts.type.medium,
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
    borderWidth: 1,
    borderColor: colors.greyD1,
    borderRadius: hp(12),
    paddingHorizontal: wp(10),
    paddingVertical: hp(6),
    backgroundColor: colors.whiteFF,
  },
  selectionCancelText: {
    color: colors.grey71,
    fontSize: fonts.size.font12,
    fontFamily: fonts.type.medium,
  },

  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  emptyText: {
    marginBottom: hp(20),
    color: colors.grey71,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font16,
  },

  noteCard: {
    backgroundColor: colors.whiteFF,
    padding: hp(14),
    borderRadius: 14,
    marginBottom: hp(12),
    borderWidth: 0.2,
    borderColor: colors.greyD5,
    elevation: 4,
    borderLeftWidth: 5,
    borderLeftColor: '#2563EB',
  },
  noteCardSelected: {
    borderColor: colors.blueTheme,
    borderWidth: 1,
    backgroundColor: '#EFF6FF',
  },
  checkWrap: {
    position: 'absolute',
    top: hp(10),
    right: wp(10),
    width: hp(20),
    height: hp(20),
    borderRadius: hp(10),
    borderWidth: 2,
    borderColor: colors.blueTheme,
    backgroundColor: colors.whiteFF,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: {
    color: colors.blueTheme,
    fontSize: fonts.size.font10,
    fontFamily: fonts.type.bold,
  },

  noteTitle: {
    fontFamily: fonts.type.medium,
    fontSize: hp(14),
    color: colors.black07,
    marginBottom: hp(6),
  },
  noteMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: hp(6),
  },
  noteMetaText: {
    color: colors.grey71,
    fontSize: fonts.size.font10,
    fontFamily: fonts.type.medium,
  },

  noteContent: {
    color: colors.grey84,
  },
  noteContentInput: {
    height: hp(120),
    borderWidth: 1,
    borderColor: colors.greyD5,
    borderRadius: 8,
    backgroundColor: colors.whiteFF,
    paddingHorizontal: hp(10),
    marginBottom: hp(5),
    textAlignVertical: 'top',
  },
  shareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: hp(8),
  },
  shareCopy: {
    flex: 1,
    paddingRight: wp(12),
  },
  shareTitle: {
    color: colors.black07,
    fontSize: fonts.size.font12,
    fontFamily: fonts.type.semiBold,
  },
  shareHint: {
    color: colors.grey71,
    fontSize: fonts.size.font10,
    fontFamily: fonts.type.regular,
    marginTop: hp(2),
  },
});

const createModalStyles = (colors) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: hp(20),
  },

  modal: {
    backgroundColor: colors.whiteFF,
    borderRadius: hp(10),
    padding: hp(20),
  },

  title: {
    fontSize: fonts.size.font18,
    fontFamily: fonts.type.semiBold,
    color: colors.black07,
    marginBottom: hp(10),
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

const createReadStyles = (colors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.whiteFF,
  },

  header: {
    // padding: hp(16),
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderWidth: 1,
    backgroundColor: colors.blueTheme,
    height: hp(60),
    alignItems: 'center',
    paddingHorizontal: hp(16)
  },
  headerReadTitle: {
    color: colors.whiteFF,
    fontSize: fonts.size.font18,
    fontFamily: fonts.type.semiBold,
  },

  closeIcon: {
    height: hp(16),
    width: hp(16),
  },

  titleContainer: {
    minHeight: hp(50),
    marginHorizontal: hp(16),
    marginTop: hp(25),
    borderBottomWidth: 1,
    borderColor: colors.greyD1,
    justifyContent: 'center',
  },

  readTitle: {
    fontSize: fonts.size.font16,
    fontFamily: fonts.type.bold,
    color: colors.black07,
  },
  readMeta: {
    color: colors.grey71,
    fontSize: fonts.size.font11,
    fontFamily: fonts.type.medium,
    marginTop: hp(4),
  },

  contentContainer: {
    flexGrow: 1,
    padding: hp(16),
  },

  readContent: {
    fontSize: hp(14),
    lineHeight: hp(22),
    color: colors.black07,
  },
});
