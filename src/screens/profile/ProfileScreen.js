import React, { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl } from 'react-native';

import { AuthContext } from '../../context/AuthContext';
import API from '../../api';
import ChildCard from '../../components/Profile/ChildCard';
import AddChildModal from '../../components/Profile/AddChildModal';
import ParentCard from '../../components/Profile/ParentCard';
import { useNavigation } from '@react-navigation/native';
import { hp } from '../../components/Common/HeightWidthRation';
import fonts from '../../theme/fonts';
import { showAlert } from '../../context/AlertContext';
import DraggableFab from '../../components/DraggableFab';
import CardSkeleton from '../../components/Common/CardSkeleton';
import { useThemedStyles, useAppTheme } from '../../context/AppThemeContext';
import eventBus from '../../utils/eventBus';


export default function ProfileScreen() {
  const navigation = useNavigation();
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();

  const { user, activeChild, switchChild, logout } = useContext(AuthContext);
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [editChild, setEditChild] = useState(null);
  const request = useRef(0);
  const fetchChildren = useCallback(async () => {
    const id = ++request.current;
    setLoading(true);
    try {
      const res = await API.children.list();
      if (id !== request.current) return;
      if (res.success) {
        const rows = Array.isArray(res.data) ? res.data : [];
        setChildren(rows);

        const selected = rows.find(child => child.id === activeChild?.id) || rows[0] || null;
        await switchChild(selected);
      } else {
        showAlert({ title: 'Error', message: res.error || 'Failed to fetch children' });
      }
    } catch (e) {
      showAlert({ title: 'Error', message: 'Something went wrong' });
    } finally {
      if (id === request.current) setLoading(false);
    }
  }, [activeChild?.id, switchChild]);


  useEffect(() => {
    fetchChildren();
    return () => { request.current += 1; };
  }, [fetchChildren]);

  useEffect(() => {
    const onChildrenUpdated = (payload = {}) => {
      const rows = Array.isArray(payload.children) ? payload.children : null;
      if (rows) {
        request.current += 1;
        setLoading(false);
        setChildren(rows);
        return;
      }
      fetchChildren();
    };

    eventBus.on('CHILDREN_UPDATED', onChildrenUpdated);
    return () => eventBus.off('CHILDREN_UPDATED', onChildrenUpdated);
  }, [fetchChildren]);


  const onEditChild = (child) => {
    setEditChild(child);
    setShowAdd(true);
  };

  const onDeleteChild = async (id) => {
    showAlert({
      title: 'Delete Child?',
      message: 'This will remove all data for this child. This cannot be undone.',
      isConfirmation: true,
      confirmText: 'Delete',
      onConfirm: async () => {
        try {
          const res = await API.children.delete(id);
          if (res.success) {
            const remaining = children.filter(child => child.id !== id);
            setChildren(remaining);
            if (activeChild?.id === id) await switchChild(remaining[0] || null);
            else await fetchChildren();
          } else {
            showAlert({ title: 'Error', message: res.error || 'Failed to delete child' });
          }
        } catch (e) {
          showAlert({ title: 'Error', message: 'Something went wrong' });
        }
      },
    });
  };

  const openCollab = (child) => {
    navigation.navigate('Caretakers');
  };

  return (
    <View style={styles.container}>
      <DraggableFab
        onPress={() => {
          setEditChild(null);
          setShowAdd(true);
        }}
        topInset={hp(90)}
        bottomInset={hp(95)}
      />
      <ParentCard user={user} onLogout={logout} />

      <View style={styles.childrenContainer}>
        <Text style={styles.sectionTitle}> All Children</Text>

        {loading && children.length === 0 ? (
          <View>
            {[1, 2].map(i => <CardSkeleton key={i} />)}
          </View>
        ) : (
          <FlatList
            data={children}
            keyExtractor={(item) => item.id.toString()}
            refreshControl={
              <RefreshControl
                refreshing={loading}
                onRefresh={fetchChildren}
                colors={[colors.blueTheme]}
              />
            }
            renderItem={({ item }) => (

              <ChildCard
                child={item}
                onEdit={() => onEditChild(item)}
                onDelete={() => onDeleteChild(item.id)}
                onCollaborate={() => openCollab(item)}
                canEdit={item?.accessRole === 'OWNER' || item?.accessRole === 'EDITOR'}
                isActive={activeChild?.id === item.id}
                onSelect={() => {
                  request.current += 1;
                  setLoading(false);
                  switchChild(item);
                  navigation.navigate('Home', {
                    screen: 'Dashboard',
                  });
                }}
              />
            )}
          />
        )}
      </View>


      <AddChildModal
        visible={showAdd}
        onClose={() => setShowAdd(false)}
        onAdded={fetchChildren}
        editChild={editChild}
      />
    </View>
  );
}

/* ---------------- STYLES ---------------- */

const createStyles = (colors) => StyleSheet.create({
  container: {
    flex: 1,
    padding: hp(14),
    backgroundColor: colors.backgroundF5F7,
  },

  childrenContainer: {
    flex: 1,
    paddingHorizontal: hp(5),
    borderRadius: 20,
    marginTop: hp(10)
  },

  sectionTitle: {
    fontSize: fonts.size.font18,
    fontFamily: fonts.type.medium,
    color: colors.black07,
    marginVertical: hp(12),
  },
});
