import React from 'react'
import { StyleSheet, Text } from 'react-native'
import { Fonts } from '../../theme/index'
import { useThemedStyles } from '../../context/AppThemeContext';
const fontSize = Fonts.size.font16;

export default function Text16 (props) {
    const { title, type, addStyle, numberOfLines } = props
    const styles = useThemedStyles(createStyles);
    return <Text numberOfLines={numberOfLines} style={[styles[type], { fontSize }, addStyle]}>{title}</Text>
}

const createStyles = (colors) => StyleSheet.create({
    bold: {
        color: colors.blueTheme,
        fontFamily: Fonts.type.bold
    },
    regular: {
        color: colors.blueTheme,
        textAlign: 'center',
        fontFamily: Fonts.type.regular
    },
    light: {
        color: colors.blueTheme,
        fontFamily: Fonts.type.light
    },
    boldBlue: {
        color: colors.blueTheme,
        fontFamily: Fonts.type.bold
    },
    regularB: {
        color: colors.black36,
        textAlign: 'center',
        fontFamily: Fonts.type.regular
    },
    semiBoldblue: {
        color: colors.blueTheme,
        fontFamily: Fonts.type.semiBold 

    },
})
