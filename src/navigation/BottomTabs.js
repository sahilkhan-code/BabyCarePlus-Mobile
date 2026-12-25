import React, { useContext } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import DashboardScreen from '../screens/dashboard/DashboardScreen';
import GrowthScreen from '../screens/growth/GrowthScreen';
import VaccinesScreen from '../screens/vaccines/VaccinesScreen';
import MedicineTabScreen from '../screens/MedicineTabScreen';
import { hp } from '../components/Common/HeightWidthRation';
import ProfileScreen from '../screens/profile/ProfileScreen';
import fonts from '../theme/fonts';
import { AuthContext } from '../context/AuthContext';
import { Image } from 'react-native';
import { BASE_URL } from '../utils/constants';
import { useAppTheme } from '../context/AppThemeContext';

const Tab = createBottomTabNavigator();

export default function BottomTabs() {
  const { activeChild, user } = useContext(AuthContext)
  const { colors } = useAppTheme();

  const imageUri = user?.profilePic?.startsWith('http')
    ? user.profilePic
    : `${BASE_URL}${user.profilePic}`;

  let initialRoute = ''
  if (!activeChild) {
    initialRoute = 'Profile'
  }
  else {
    initialRoute = 'Dashboard'
  }
  return (
    <Tab.Navigator
      initialRouteName={initialRoute}
      screenOptions={({ route }) => ({
        headerShown: false,

        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          switch (route.name) {
            case 'Dashboard':
              iconName = focused
                ? 'view-dashboard'
                : 'view-dashboard-outline';
              break;

            case 'Growth':
              iconName = focused
                ? 'chart-line'
                : 'chart-line-variant';
              break;

            case 'Vaccines':
              iconName = 'needle';
              break;
            case 'Medicine':
              iconName = focused ? 'medical-bag' : 'medical-bag';
              break;

            case 'Profile':
              if (imageUri) {
                return (
                  <Image
                    source={{ uri: imageUri }}
                    style={{
                      width: size + 6,
                      height: size + 6,
                      borderRadius: (size + 6) / 2,
                      borderWidth: 2,
                      borderColor: focused ? colors.ytd : colors.blueTheme,
                    }}
                  />
                );
              } else {
                iconName = 'account';
              }
              break;

            default:
              iconName = 'circle';
          }

          return (
            <MaterialCommunityIcons
              name={iconName}
              size={size}
              color={color}
            />
          );
        },

        tabBarActiveTintColor: colors.ytd,
        tabBarInactiveTintColor: colors.blueTheme,

        tabBarStyle: {
          height: hp(60),
          backgroundColor: colors.whiteFF,
          borderWidth: 0.2,
          borderColor: colors.greyD1,
          margin: hp(10),
          borderRadius: 50,
          paddingTop: hp(6)
        },
        tabBarLabelStyle: {
          fontSize: fonts.size.font10,
          fontFamily: fonts.type.semiBold,
        },
      })}
    >
      <Tab.Screen name="Dashboard" navigationKey={String(activeChild?.id)} component={DashboardScreen} />
      <Tab.Screen name="Growth" navigationKey={String(activeChild?.id)} component={GrowthScreen} />
      <Tab.Screen name="Vaccines" navigationKey={String(activeChild?.id)} component={VaccinesScreen} />
      <Tab.Screen name="Medicine" navigationKey={String(activeChild?.id)} component={MedicineTabScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
