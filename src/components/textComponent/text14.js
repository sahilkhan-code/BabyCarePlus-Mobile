import React from 'react'
import { StyleSheet, Text } from 'react-native'
import { Fonts, Colors } from '../../theme/index'
const fontSize = Fonts.size.font14

export default function Text14 (props) {
    const { title, type, addStyle, numberOfLines } = props
    return <Text numberOfLines={numberOfLines} style={[styles[type], {fontSize}, addStyle]}>{title}</Text>
}

const styles = StyleSheet.create({
    bold: {
        color: Colors.blueTheme,
        fontFamily: Fonts.type.bold,
    },
    regular: {
        color: Colors.blueTheme,
        fontFamily: Fonts.type.regular
    },
    light: {
        color: Colors.black34,
        fontFamily: Fonts.type.light
    },
    semiboldGrey84: {
        color: Colors.blueTheme,
        fontFamily: Fonts.type.semiBold
    },
    boldBlue: {
        color: Colors.blueTheme,
        fontFamily: Fonts.type.bold
    },
    BlackB: {
        color: Colors.blueTheme,
        fontFamily: Fonts.type.regular
    },
    BlackL: {
        color: Colors.blueTheme,
        fontFamily: Fonts.type.light
    },
    BlackBo: {
        color: Colors.blueTheme,
        fontFamily: Fonts.type.bold
    },
    regularBlue: {
        color: Colors.blueTheme,
        fontFamily: Fonts.type.regular
    },
    BlackSemibold: {
        color: Colors.blueTheme,
        fontFamily: Fonts.type.semiBold
    },

})