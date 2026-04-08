import React, { useContext, useEffect, useState } from 'react';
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


export default function ProfileScreen() {
  const navigation = useNavigation();
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();

  const { user, activeChild, switchChild, logout } = useContext(AuthContext);
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [editChild, setEditChild] = useState(null);


  useEffect(() => {
    fetchChildren();
  }, []);

  const fetchChildren = async () => {
    setLoading(true);
    try {
      const res = await API.children.list();
      if (res.success) {
        setChildren(res.data);
      } else {
        showAlert({ title: 'Error', message: res.error || 'Failed to fetch children' });
      }
    } catch (e) {
      showAlert({ title: 'Error', message: 'Something went wrong' });
    } finally {
      setLoading(false);
    }
  };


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
