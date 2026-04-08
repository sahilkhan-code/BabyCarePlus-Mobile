import React from 'react'
import { StyleSheet, Text } from 'react-native'
import { Fonts } from '../../theme/index'
import { useThemedStyles } from '../../context/AppThemeContext';
const fontSize = Fonts.size.font18;

export default function Text18 (props) {
    const { title, type, addStyle,numberOfLines } = props
    const styles = useThemedStyles(createStyles);
    return <Text numberOfLines={numberOfLines?null:1} style={[styles[type], { fontSize }, addStyle]}>{title}</Text>
}

const createStyles = (colors) => StyleSheet.create({
    bold: {
        color: colors.blueTheme,
        fontFamily: Fonts.type.bold
    },
    semiBold: {
        color: colors.blueTheme,
        fontFamily: Fonts.type.semiBold
    },
    regular: {
        color: colors.blueTheme,
        fontFamily: Fonts.type.regular
    },
    light: {
        color: colors.blueTheme,
        fontFamily: Fonts.type.light
    }
})
