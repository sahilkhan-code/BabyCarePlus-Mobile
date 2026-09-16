import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import AppButton from '../Common/AppButton';
import { hp, wp } from '../Common/HeightWidthRation';
import { BASE_URL } from '../../utils/constants';
import images from '../../utils/images';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';

export default function ParentCard({ user, onLogout, addStyle }) {


    if (!user) return null;

    const rawPic = user?.profilePic;
    const imageUri =
      typeof rawPic === 'string' && rawPic.trim()
        ? rawPic.trim().startsWith('http')
          ? rawPic.trim()
          : `${BASE_URL}${rawPic.trim()}`
        : null;

    return (
        <View style={[styles.card, addStyle]}>
            <View style={styles.innerContainer}>
                <Image
                    source={
                        imageUri
                            ? { uri: imageUri }
                            : images.profile
                    } 
                    style={styles.image}
                    resizeMode='contain'
                />
                <View style={styles.textContainer}>
                    <Text style={styles.name}>{user.name}</Text>
                    <Text style={styles.email}>{user.email}</Text>
                </View>
            </View>

        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: colors.whiteFF,
        padding: hp(16),
        borderRadius: 16,
        elevation: 4,
    },
    name: {
        fontSize: fonts.size.font18,
        fontFamily: fonts.type.semiBold,
        color: colors.black07,
    },
    email: {
        fontSize: fonts.size.font14,
        color: colors.gray79,
        fontFamily: fonts.type.regular
    },
    innerContainer: {
        flexDirection: 'row',
        alignItems: 'center'
    },
    image: {
        width: wp(80),
        height: hp(65),
        borderRadius: 50,
        marginRight: hp(10)
    },
    textContainer: {
        justifyContent: 'center'
    }
});