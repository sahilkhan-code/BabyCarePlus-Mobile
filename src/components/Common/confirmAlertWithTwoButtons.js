import { View, Text, Modal, StyleSheet } from 'react-native'
import React from 'react'
import AppButton from './AppButton';
import { hp, wp } from './HeightWidthRation';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';

const confirmAlertWithTwoButtons = (props) => {

    const { visible, title, firstButtonPressed, secondButtonPressed } = props;
    return (
        <Modal
            visible={visible}
            transparent
        >
            <View style={styles.overlay}>
                <View style={styles.container}>
                    <Text style={styles.title}>{title}</Text>
                    <View style={styles.buttonContainer}>
                        <AppButton title="OK" onPress={firstButtonPressed} addStyle={styles.buttons} />
                        <AppButton title="Cancel" onPress={secondButtonPressed} addStyle={styles.buttons} />
                    </View>
                </View>
            </View>
        </Modal>
    )
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center'
    },
    container: {
        backgroundColor: colors.whiteFF,
        height: hp(120),
        width: wp(330),
        borderRadius: hp(10),
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: hp(10)
    },
    buttonContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        width: '100%'
    },
    buttons: {
        width: wp(100),
        height: hp(40),
    },
    title: {
        fontSize: fonts.size.font16,
        fontFamily: fonts.type.semiBold,
        marginBottom: hp(20),
        textAlign: 'center',
        color: colors.slate900,
    }
})

export default confirmAlertWithTwoButtons