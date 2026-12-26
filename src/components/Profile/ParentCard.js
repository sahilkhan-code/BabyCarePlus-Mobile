import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { TouchableOpacity } from 'react-native';
import { AuthContext } from '../../context/AuthContext';
import { pickProfilePhoto } from '../../utils/pickProfilePhoto';
import { showAlert } from '../../context/AlertContext';
import { hp, wp } from '../Common/HeightWidthRation';
import resolveMediaUri from '../../utils/resolveMediaUri';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';

export default function ParentCard({ user, onLogout, addStyle }) {


    const { updatePhoto } = React.useContext(AuthContext);
    const [busy, setBusy] = React.useState(false);
    const choosePhoto = async () => {
        setBusy(true);
        try {
            const photo = await pickProfilePhoto();
            if (photo) await updatePhoto(photo);
        } catch {
            showAlert({ title: 'Photo upload failed', message: 'Check your connection and try again.' });
        } finally {
            setBusy(false);
        }
    };
    if (!user) return null;

    const imageUri = resolveMediaUri(user.profilePic);

    return (
        <View style={[styles.card, addStyle]}>
            <View style={styles.innerContainer}>
                {imageUri ? <Image
                    source={{ uri: imageUri }}
                    style={styles.image}
                    resizeMode='contain'
                /> : null}
                <View style={styles.textContainer}>
                    <Text style={styles.name}>{user.name}</Text>
                    <Text style={styles.email}>{user.email}</Text>
                    <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={choosePhoto}>
                        <Text style={styles.photoAction}>{busy ? 'Please wait...' : imageUri ? 'Change photo' : 'Add photo'}</Text>
                    </TouchableOpacity>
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
    photoAction: { color: '#12685E', paddingVertical: 8, fontWeight: '600' },
    textContainer: {
        flex: 1,
        justifyContent: 'center'
    }
});