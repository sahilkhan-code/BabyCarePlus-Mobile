import React from 'react'
import { StyleSheet, Text } from 'react-native'
import { Fonts } from '../../theme/index'
import { useThemedStyles } from '../../context/AppThemeContext';
const fontSize = Fonts.size.font10

export default function Text10 (props) {
    const { title, type, addStyle } = props
    const styles = useThemedStyles(createStyles);
    return <Text style={[styles[type], {fontSize}, addStyle]}>{title}</Text>
}

const createStyles = (colors) => StyleSheet.create({
    bold: {
        color: colors.blueTheme,
        fontFamily: Fonts.type.bold
    },
    regular: {
        color: colors.blueTheme,
        fontFamily: Fonts.type.regular
    },
    light: {
        color: colors.blueTheme,
        fontFamily: Fonts.type.light
    },
    semiboldGrey84: {
        color: colors.grey84,
        fontFamily: Fonts.type.semiBold
    },
    boldBlue: {
        color: colors.blueTheme,
        fontFamily: Fonts.type.bold
    }
}) 
