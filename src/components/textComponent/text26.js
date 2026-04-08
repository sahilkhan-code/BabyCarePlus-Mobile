import React from 'react'
import { StyleSheet, Text } from 'react-native'
import { Fonts } from '../../theme/index'
import { useThemedStyles } from '../../context/AppThemeContext';
const fontSize = Fonts.size.font26;

export default function Text26 (props) {
    const { title, type, addedStyle } = props
    const styles = useThemedStyles(createStyles);
    return <Text style={[styles[type], { fontSize }, addedStyle]}>{title}</Text>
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
    }
})
