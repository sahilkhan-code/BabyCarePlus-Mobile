import React from 'react'
import { StyleSheet, Text } from 'react-native'
import { Fonts, Colors } from '../../theme/index'
const fontSize = Fonts.size.font16;

export default function Text16 (props) {
    const { title, type, addStyle, numberOfLines } = props
    return <Text numberOfLines={numberOfLines} style={[styles[type], { fontSize }, addStyle]}>{title}</Text>
}

const styles = StyleSheet.create({
    bold: {
        color: Colors.blueTheme,
        fontFamily: Fonts.type.bold
    },
    regular: {
        color: Colors.blueTheme,
        textAlign: 'center',
        fontFamily: Fonts.type.regular
    },
    light: {
        color: Colors.blueTheme,
        fontFamily: Fonts.type.light
    },
    boldBlue: {
        color: Colors.blueTheme,
        fontFamily: Fonts.type.bold
    },
    regularB: {
        color: Colors.black36,
        textAlign: 'center',
        fontFamily: Fonts.type.regular
    },
    semiBoldblue: {
        color: Colors.blueTheme,
        fontFamily: Fonts.type.semiBold 

    },
})