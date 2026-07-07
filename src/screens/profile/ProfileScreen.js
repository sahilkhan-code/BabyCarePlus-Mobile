import React, { useCallback, useContext, useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl } from 'react-native';

import { AuthContext } from '../../context/AuthContext';
import API from '../../api';
import ChildCard from '../../components/Profile/ChildCard';
import AddChildModal from '../../components/Profile/AddChildModal';
import ParentCard from '../../components/Profile/ParentCard';
import CollaborationModal from '../../components/Profile/CollaborationModal';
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
  const [showCollab, setShowCollab] = useState(false);
  const [collabChild, setCollabChild] = useState(null);


  useEffect(() => {
    fetchChildren();
  }, [fetchChildren]);

  useEffect(() => {
    const onChildrenUpdated = (payload = {}) => {
      const rows = Array.isArray(payload.children) ? payload.children : null;
      if (rows) {
        setChildren(rows);
        return;
      }
      fetchChildren();
    };

    eventBus.on('CHILDREN_UPDATED', onChildrenUpdated);
    return () => eventBus.off('CHILDREN_UPDATED', onChildrenUpdated);
  }, [fetchChildren]);

  useEffect(() => {
    const onInviteToken = ({ token }) => {
      if (!token) return;
      setCollabChild(activeChild || children?.[0] || null);
      setShowCollab(true);
    };

    eventBus.on('INVITE_TOKEN_RECEIVED', onInviteToken);
    return () => eventBus.off('INVITE_TOKEN_RECEIVED', onInviteToken);
  }, [activeChild, children]);

  const fetchChildren = useCallback(async () => {
    setLoading(true);
    try {
      const res = await API.children.list();
      if (res.success) {
        const rows = Array.isArray(res.data) ? res.data : [];
        setChildren(rows);

        if (activeChild?.id) {
          const refreshedActiveChild = rows.find((child) => Number(child.id) === Number(activeChild.id));
          if (refreshedActiveChild) {
            await switchChild(refreshedActiveChild);
          }
        } else if (rows.length === 1) {
          await switchChild(rows[0]);
        }
      } else {
        showAlert({ title: 'Error', message: res.error || 'Failed to fetch children' });
      }
    } catch (e) {
      showAlert({ title: 'Error', message: 'Something went wrong' });
    } finally {
      setLoading(false);
    }
  }, [activeChild?.id, switchChild]);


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
            fetchChildren();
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
    setCollabChild(child);
    setShowCollab(true);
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
                  switchChild(item);
                  // navigation.navigate('Home');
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
      <CollaborationModal
        visible={showCollab}
        onClose={() => setShowCollab(false)}
        child={collabChild}
        currentUserId={user?.id}
        onUpdated={async (result) => {
          await fetchChildren();
          if (result?.selectChildId) {
            const listRes = await API.children.list();
            if (listRes.success) {
              const rows = Array.isArray(listRes.data) ? listRes.data : [];
              const selected = rows.find((c) => c.id === result.selectChildId);
              if (selected) {
                switchChild(selected);
              }
            }
          }
        }}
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
