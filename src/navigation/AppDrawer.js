import React, { useContext, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
} from 'react-native';
import {
  createDrawerNavigator,
  DrawerContentScrollView,
} from '@react-navigation/drawer';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import BottomTabs from './BottomTabs';
import NotesScreen from '../screens/notes/NotesScreen';
import RemindersScreen from '../screens/reminders/RemindersScreen';
import CaretakersScreen from '../screens/caretakers/CaretakersScreen';
import CustomHeader from '../components/Common/CustomHeader';
import images from '../utils/images';
import fonts from '../theme/fonts';
import { hp, wp } from '../components/Common/HeightWidthRation';
import { AuthContext } from '../context/AuthContext';
import SettingsScreen from '../screens/settings/SettingsScreen'
import HistoryScreen from '../screens/History/HistoryScreen'
import BabyWeekScreen from '../screens/babyWeek/babyWeekScreen'
import { useAppTheme } from '../context/AppThemeContext';
import { isViewerForChild } from '../utils/childPermissions';

const Drawer = createDrawerNavigator();

/* ================= CUSTOM DRAWER CONTENT ================= */
function CustomDrawerContent(props) {
  const { state, navigation } = props;
  const currentRoute = state.routeNames[state.index];
  const { logout, activeChild } = useContext(AuthContext);
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const isViewer = activeChild ? isViewerForChild(activeChild) : false;

  const DrawerItem = ({ label, icon, routeName }) => {
    const focused = currentRoute === routeName;

    return (
      <TouchableOpacity
        style={[styles.item, focused && styles.activeItem]}
        onPress={() => navigation.navigate(routeName)}
      >
        <Icon
          name={icon}
          size={22}
          color={focused ? colors.blueTheme : colors.slate700}
        />
        <Text style={[styles.label, focused && styles.activeLabel]}>
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <DrawerContentScrollView {...props} style={{ backgroundColor: colors.whiteFF }}>
        {/* BRANDING */}
        <View style={styles.header}>
          <Image
            source={images.babyCare}
            resizeMode="contain"
            style={{ width: wp(200), height: hp(40), alignSelf: 'center' }}
          />
          <Text style={styles.byText}>by OpsRiver</Text>
        </View>

        {/* ITEMS */}
        <DrawerItem label="Home" routeName="Home" icon="home-variant-outline" />
        <DrawerItem label="My Diary" routeName="Notes" icon="notebook-outline" />
        <DrawerItem label="Caretakers & Collaborators" routeName="Caretakers" icon="account-group-outline" />
        {!isViewer ? <DrawerItem label="Reminders" routeName="Reminders" icon="bell-ring-outline" /> : null}
        <DrawerItem label="Settings" routeName="Settings" icon="cog-outline" />
      </DrawerContentScrollView>

      <View style={styles.logoutContainer}>
        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Icon name="logout" size={20} color={colors.redCancel} />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

/* ================= DRAWER NAVIGATOR ================= */
export default function AppDrawer() {
  const { activeChild } = useContext(AuthContext);
  const { colors } = useAppTheme();
  const isViewer = activeChild ? isViewerForChild(activeChild) : false;

  return (
    <Drawer.Navigator
      initialRouteName={'Home'}
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        sceneStyle: { backgroundColor: colors.backgroundF5F7 },
        drawerStyle: { backgroundColor: colors.whiteFF },
        drawerPosition: 'right',
        swipeEdgeWidth: 0,
      }}

    >
      {/* HOME → MENU ONLY */}
      <Drawer.Screen
        name="Home"
        component={BottomTabs}
        options={{
          header: (props) => (
            <CustomHeader {...props} isHome />
          ),
        }}
      />

      {/* NOTES → BACK + MENU */}
      <Drawer.Screen
        name="Notes"
        component={NotesScreen}
        options={{
          header: (props) => (
            <CustomHeader {...props} title="My Diary" />
          ),
        }}
      />

      {/* REMINDERS → BACK + MENU */}
      {!isViewer ? (
        <Drawer.Screen
          name="Reminders"
          component={RemindersScreen}
          options={{
            header: (props) => (
              <CustomHeader {...props} title="Reminders" />
            ),
          }}
        />
      ) : null}


      {/* CARETAKERS → BACK + MENU */}
      <Drawer.Screen
        name="Caretakers"
        component={CaretakersScreen}
        options={{
          header: (props) => (
            <CustomHeader {...props} title="Caretakers & Collaborators" />
          ),
        }}
      />

      {/* Settings → BACK + MENU */}
      <Drawer.Screen
        name="Settings"
        component={SettingsScreen}
        // icon="cog-outline"
        options={{
          header: (props) => (
            <CustomHeader {...props} title="Settings" />
          ),
        }}
      />
      <Drawer.Screen
        name="HistoryScreen"
        component={HistoryScreen}
        options={{
          header: (props) => (
            <CustomHeader {...props} title="History" />
          ),
        }}
      />
      <Drawer.Screen
        name="BabyWeekScreen"
        component={BabyWeekScreen}
        options={{
          header: (props) => (
            <CustomHeader {...props} title="Profile" />
          ),
        }}
      />
    </Drawer.Navigator>
  );
}

/* ================= STYLES ================= */
const createStyles = (colors) => StyleSheet.create({
  header: {
    padding: wp(20),
    borderBottomWidth: 1,
    borderColor: colors.slate200,
  },
  byText: {
    fontSize: fonts.size.font12,
    color: colors.slate500,
    marginTop: hp(4),
    textAlign: 'right',
    marginRight: wp(20),
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: hp(14),
    paddingHorizontal: wp(20),
  },
  label: {
    marginLeft: wp(16),
    fontSize: fonts.size.font15,
    color: colors.slate900,
    fontFamily: fonts.type.regular,
  },
  activeItem: {
    backgroundColor: colors.indigo50,
    borderRadius: hp(8),
    marginHorizontal: wp(8),
  },
  activeLabel: {
    color: colors.blueTheme,
    fontFamily: fonts.type.bold,
  },
  logoutContainer: {
    borderTopWidth: 1,
    borderColor: colors.slate200,
    padding: wp(16),
    marginBottom: hp(16),
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoutText: {
    marginLeft: wp(12),
    fontSize: fonts.size.font15,
    fontFamily: fonts.type.semiBold,
    color: colors.redCancel,
  },
});
