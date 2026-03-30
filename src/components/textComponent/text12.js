import React from 'react'
import { StyleSheet, Text } from 'react-native'
import { Fonts, Colors } from '../../theme/index'
const fontSize = Fonts.size.font12

export default function Text12 (props) {
    const { title, type, addStyle, numberOfLines } = props
    return <Text numberOfLines={numberOfLines ? numberOfLines:1} style={[styles[type], {fontSize}, addStyle]}>{title}</Text>
}

const styles = StyleSheet.create({
    bold: {
        color: Colors.blueTheme,
        fontFamily: Fonts.type.bold
    },
    regular: {
        color: Colors.blueTheme,
        fontFamily: Fonts.type.regular
    },
    regularBlack36: {
        color: Colors.black36,
        fontFamily: Fonts.type.regular
    },
    light: {
        color: Colors.blueTheme,
        fontFamily: Fonts.type.light
    },
    semiboldGrey84: {
        color: Colors.grey84,
        fontFamily: Fonts.type.semiBold
    },
    errorRed:{
        color:Colors.errorColor,
        fontFamily: Fonts.type.regular

    }
}) 