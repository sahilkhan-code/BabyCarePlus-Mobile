import React from 'react'
import { StyleSheet, Text } from 'react-native'
import { Fonts } from '../../theme/index'
import { useThemedStyles } from '../../context/AppThemeContext';
const fontSize = Fonts.size.font14

export default function Text14 (props) {
    const { title, type, addStyle, numberOfLines } = props
    const styles = useThemedStyles(createStyles);
    return <Text numberOfLines={numberOfLines} style={[styles[type], {fontSize}, addStyle]}>{title}</Text>
}

const createStyles = (colors) => StyleSheet.create({
    bold: {
        color: colors.blueTheme,
        fontFamily: Fonts.type.bold,
    },
    regular: {
        color: colors.blueTheme,
        fontFamily: Fonts.type.regular
    },
    light: {
        color: colors.black34,
        fontFamily: Fonts.type.light
    },
    semiboldGrey84: {
        color: colors.blueTheme,
        fontFamily: Fonts.type.semiBold
    },
    boldBlue: {
        color: colors.blueTheme,
        fontFamily: Fonts.type.bold
    },
    BlackB: {
        color: colors.blueTheme,
        fontFamily: Fonts.type.regular
    },
    BlackL: {
        color: colors.blueTheme,
        fontFamily: Fonts.type.light
    },
    BlackBo: {
        color: colors.blueTheme,
        fontFamily: Fonts.type.bold
    },
    regularBlue: {
        color: colors.blueTheme,
        fontFamily: Fonts.type.regular
    },
    BlackSemibold: {
        color: colors.blueTheme,
        fontFamily: Fonts.type.semiBold
    },

})
