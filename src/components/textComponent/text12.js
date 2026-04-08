import React from 'react'
import { StyleSheet, Text } from 'react-native'
import { Fonts } from '../../theme/index'
import { useThemedStyles } from '../../context/AppThemeContext';
const fontSize = Fonts.size.font12

export default function Text12 (props) {
    const { title, type, addStyle, numberOfLines } = props
    const styles = useThemedStyles(createStyles);
    return <Text numberOfLines={numberOfLines ? numberOfLines:1} style={[styles[type], {fontSize}, addStyle]}>{title}</Text>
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
    regularBlack36: {
        color: colors.black36,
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
    errorRed:{
        color:colors.errorColor,
        fontFamily: Fonts.type.regular

    }
}) 
