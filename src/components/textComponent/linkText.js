import React from 'react'
import { StyleSheet, Text, TouchableOpacity } from 'react-native'
import { Fonts, Colors, AppStyles } from '../../theme/index'
import { widthPercentageToDP, heightPercentageToDP } from 'react-native-responsive-screen'


export default function LinkText (props) {
    const {title, linkPressed, containerStyle, testId,textWithImage} = props
    return (
        <TouchableOpacity accessibilityLabel={testId} testID={testId} nativeID={testId} hitSlop={AppStyles.hitslop} onPress={()=>{(linkPressed) && linkPressed()}} style={[textWithImage ? styles.containerImage:styles.container, containerStyle]}>
            <Text style={styles.bold}>{title}</Text>
        </TouchableOpacity>
    )
}
const styles = StyleSheet.create({
    bold: {
        fontSize: Fonts.size.font14,
        color: Colors.blueTheme,
        fontFamily: Fonts.type.bold
    },
    container:{
        marginTop: heightPercentageToDP(2.85),
        alignSelf: 'flex-end',
        marginRight: widthPercentageToDP(6.4)
    },
    containerImage:{
        alignSelf: 'flex-end',
    }
})