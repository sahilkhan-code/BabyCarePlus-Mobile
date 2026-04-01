import React, { useEffect, useState, useRef, useContext, useCallback } from "react";
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    ImageBackground,
    Dimensions,
} from "react-native";
import LinearGradient from "react-native-linear-gradient";
import { widthPercentageToDP as wp, heightPercentageToDP as hp } from "react-native-responsive-screen";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import Carousel from "react-native-reanimated-carousel";
import { useFocusEffect } from "@react-navigation/native";
import { AuthContext } from "../../context/AuthContext";
import { loadBabyWeeks } from "../../utils/babyContentLoader";
import images from "../../utils/images";
import fonts from "../../theme/fonts";
import colors from "../../theme/colors";
import { parseDateOfBirth } from "../../utils/parseDateOfBirth";

const { width } = Dimensions.get("window");
const ITEM_WIDTH = wp(15);
const SPACING = wp(3);
const SNAP = ITEM_WIDTH + SPACING;

const getStageFromWeek = (week) => {
    if (!week) return 1;
    if (week <= 4) return 1;
    if (week <= 8) return 2;
    if (week <= 12) return 3;
    if (week <= 16) return 4;
    if (week <= 20) return 5;
    if (week <= 28) return 6;
    if (week <= 36) return 7;
    if (week <= 44) return 8;
    return 9;
};

export default function BabyWeekScreen() {
    const { activeChild } = useContext(AuthContext);
    const flatRef = useRef(null);
    const cardCarouselRef = useRef(true);

    const [weeks, setWeeks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedWeek, setSelectedWeek] = useState(0);
    const [cardIndex, setCardIndex] = useState(0);

    const getCurrentWeekFromDOB = (dob) => {
        if (!dob) return 1;
        const birthDate = parseDateOfBirth(dob);
        if (!birthDate) return 1;
        const today = new Date();
        const diffDays = Math.floor((today - birthDate) / (1000 * 60 * 60 * 24));
        let week = Math.floor(diffDays / 7) + 1;
        if (week < 1) week = 1;
        if (week > 52) week = 52;
        return week;
    };

    useEffect(() => {
        const fetchData = async () => {
            const data = await loadBabyWeeks();
            setWeeks(data || []);
            setLoading(false);
        };
        fetchData();
    }, []);

    useEffect(() => {
        if (!cardCarouselRef.current) return;

        setTimeout(() => {
            cardCarouselRef.current.scrollTo({
                index: 0,
                animated: false,
            });
            setCardIndex(0);
        }, 100);

    }, [selectedWeek]);

    useFocusEffect(
        useCallback(() => {
            if (!activeChild?.dateOfBirth || weeks.length === 0) return;
            const currentWeek = getCurrentWeekFromDOB(activeChild.dateOfBirth);
            const index = weeks.findIndex((i) => Number(i.week) === Number(currentWeek));
            const finalIndex = index !== -1 ? index : 0;
            setSelectedWeek(finalIndex);
            setTimeout(() => {
                flatRef.current?.scrollToOffset({
                    offset: finalIndex * SNAP,
                    animated: true,
                });
            }, 400);
        }, [activeChild?.dateOfBirth, weeks])
    );

    const scrollToCenter = (index) => {
        if (!flatRef.current) return;
        const itemWidth = wp(16);
        const offset = (wp(100) / 2) - (itemWidth / 2);
        flatRef.current.scrollToOffset({
            offset: (itemWidth * index) - offset,
            animated: true,
        });
    };

    if (loading) {
        return (
            <View style={styles.loader}>
                <ActivityIndicator size="large" color="#7C6CFF" />
            </View>
        );
    }

    const weekData = weeks[selectedWeek] || {};
    const stage = getStageFromWeek(weekData.week);

    const stageImages = {
        1: images.stage1,
        2: images.stage2,
        3: images.stage3,
        4: images.stage4,
        5: images.stage5,
        6: images.stage6,
        7: images.stage7,
        8: images.stage8,
        9: images.stage9,
    };

    const cards = [
        { title: "Baby Development", text: weekData.baby, icon: "baby-face-outline", color: "#FF8A65" },
        { title: "Mother Recovery", text: weekData.mother, icon: "heart-outline", color: "#FF5C8D" },
        { title: "Sleep", text: weekData.sleep, icon: "sleep", color: "#6C63FF" },
        { title: "Feeding", text: weekData.feeding, icon: "food-apple", color: "#00B894" },
        { title: "Tips", text: weekData.tips, icon: "lightbulb-outline", color: "#FDCB6E" },
        { title: "Doctor", text: weekData.doctor, icon: "doctor", color: "#FF4D4F" },
    ].filter(c => c.text);

    return (
        <ImageBackground
            source={stageImages[stage]}
            style={styles.bg}
            resizeMode="cover"
        >
            <LinearGradient colors={["rgba(0,0,0,0.2)", "rgba(0,0,0,0.6)"]} style={styles.overlay} />
            <View style={{ marginTop: hp(3), height: hp(12) }}>

                <View
                    style={{
                        position: "absolute",
                        left: "50%",
                        marginLeft: -(ITEM_WIDTH / 2),
                        width: SNAP,
                        height: hp(10),
                        borderRadius: 30,
                        backgroundColor: "#7C6CFF",
                        // zIndex: 10,
                    }}
                />

                <FlatList
                    ref={flatRef}
                    data={weeks}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    snapToInterval={SNAP}
                    snapToAlignment="start"
                    disableIntervalMomentum={true}
                    decelerationRate="fast"
                    bounces={false}
                    contentContainerStyle={{
                        paddingHorizontal: width / 2 - ITEM_WIDTH / 2,
                    }}
                    keyExtractor={(i) => i.week.toString()}

                    onMomentumScrollEnd={(e) => {
                        const offset = e.nativeEvent.contentOffset.x;
                        let index = Math.round(offset / SNAP);

                        if (index < 0) index = 0;
                        if (index > weeks.length - 1) index = weeks.length - 1;

                        setSelectedWeek(index);
                    }}

                    renderItem={({ item, index }) => (
                        <View
                            style={{
                                width: SNAP,
                                height: hp(10),
                                justifyContent: "center",
                                alignItems: "center",
                            }}
                        >
                            <Text
                                style={{
                                    fontSize: fonts.size.font17,
                                    fontFamily: fonts.type.semiBold,
                                    color: selectedWeek === index ? "#fff" : "rgba(255,255,255,0.6)",
                                }}
                            >
                                {item.week}
                            </Text>
                        </View>
                    )}
                />
            </View>

            {/* TITLE */}
            <View style={styles.titleWrap}>
                <Text style={styles.weekBig}>Week {weekData.week}</Text>
                <Text style={styles.subtitle}>{weekData.title}</Text>
            </View>

            {/* CARDS */}
            <View style={styles.carouselWrap}>
                <Carousel
                    ref={cardCarouselRef}
                    width={width}
                    height={hp(20)}
                    data={cards}
                    onSnapToItem={(i) => setCardIndex(i)}
                    renderItem={({ item }) => (
                        <View style={styles.card}>
                            <View style={{ flexDirection: "row", alignItems: "center" }}>
                                <Icon name={item.icon} size={wp(6)} color={item.color} />
                                <Text style={styles.cardTitle}>{item.title}</Text>
                            </View>
                            <Text style={styles.cardText}>{item.text}</Text>
                        </View>
                    )}
                />

                {/* dots */}
                <View style={styles.dots}>
                    {cards.map((_, i) => (
                        <View key={i} style={[styles.dot, cardIndex === i && styles.activeDot]} />
                    ))}
                </View>
            </View>
        </ImageBackground>
    );
}

const styles = StyleSheet.create({
    bg: { flex: 1 },
    overlay: { ...StyleSheet.absoluteFillObject },
    loader: { flex: 1, justifyContent: "center", alignItems: "center" },

    weekWrap: {
        marginTop: hp(3),
        alignItems: "center",
    },

    weekPill: {
        backgroundColor: "rgba(255,255,255,0.4)",
        borderRadius: 30,
        marginHorizontal: wp(1.5),
        height: hp(10),
        width: wp(15),
        justifyContent: "center",
        alignItems: "center",
    },

    activeWeek: { backgroundColor: "#7C6CFF" },
    weekText: { fontSize: fonts.size.font17, color: "#222", fontFamily: fonts.type.semiBold },

    titleWrap: {
        alignItems: "center",
        marginTop: hp(4),
    },

    weekBig: {
        fontSize: fonts.size.font35,
        color: colors.whiteFF,
        fontFamily: fonts.type.bold,
    },

    subtitle: {
        fontSize: fonts.size.font16,
        color: colors.whiteFF,
        marginTop: hp(0.5),
    },

    carouselWrap: {
        position: "absolute",
        bottom: hp(6),
        width: "100%",
    },

    card: {
        marginHorizontal: wp(6),
        backgroundColor: "rgba(255,255,255,0.92)",
        borderRadius: 25,
        padding: wp(6),
    },

    cardTitle: {
        fontSize: fonts.size.font17,
        fontFamily: fonts.type.semiBold,
        marginLeft: wp(2),
        color: colors.black,
    },

    cardText: {
        fontSize: fonts.size.font15,
        color: colors.black,
        marginTop: hp(1.5),
        lineHeight: hp(2.8),
        fontFamily: fonts.type.regular,
    },

    dots: {
        flexDirection: "row",
        justifyContent: "center",
        marginTop: hp(2),
    },

    dot: {
        width: 8,
        height: 8,
        borderRadius: 10,
        backgroundColor: "#ccc",
        marginHorizontal: 4,
    },

    activeDot: {
        backgroundColor: "#7C6CFF",
        width: 18,
    },
});
