import React, { useContext, useEffect, useState, useRef, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    FlatList,
    TextInput,
    KeyboardAvoidingView,
    Platform,
    ActivityIndicator,
} from 'react-native';

import SwipeableSheet from './SwipeableSheet';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';
import { hp, wp } from './HeightWidthRation';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AuthContext } from '../../context/AuthContext';
import API from '../../api';
import { canEditChildData } from '../../utils/childPermissions';
import { showAlert } from '../../context/AlertContext';
import moment from 'moment';

export default function CaregiverChatSheet({ visible, onClose }) {
    const { activeChild, user } = useContext(AuthContext);
    const canSend = canEditChildData(activeChild);
    const [messages, setMessages] = useState([]);
    const [text, setText] = useState('');
    const [sending, setSending] = useState(false);
    const flatListRef = useRef(null);

    const normalizeMessages = useCallback((payload) => {
        if (Array.isArray(payload)) return payload;
        if (Array.isArray(payload?.data)) return payload.data;
        return [];
    }, []);

    const request = useRef(0);
    const fetchMessages = useCallback(async () => {
        const id = ++request.current;
        if (!activeChild?.id) return;
        try {
            const res = await API.children.getMessages(activeChild.id);
            if (res?.success && id === request.current) {
                setMessages(normalizeMessages(res.data));
            }
        } catch (e) {
            console.error('Failed to fetch chat messages', e);
        }
    }, [activeChild?.id, normalizeMessages]);

    useEffect(() => {
        if (!visible || !activeChild?.id) return;

        fetchMessages();

        // Leave room for writes and other screens within the shared API limit.
        const interval = setInterval(fetchMessages, 15000);
        return () => { request.current += 1; clearInterval(interval); };
    }, [visible, activeChild?.id, fetchMessages]);

    useEffect(() => {
        setText('');
        setMessages([]);
    }, [activeChild?.id]);

    const handleSend = async () => {
        if (!canSend || !text.trim() || !activeChild?.id || sending) return;
        try {
            setSending(true);
            const msgText = text.trim();
            const res = await API.children.sendMessage(activeChild.id, msgText);
            if (res?.success) {
                request.current += 1;
                setText(current => current.trim() === msgText ? '' : current);
                const createdMessage = res?.data?.data || res?.data || null;
                if (createdMessage && typeof createdMessage === 'object' && !Array.isArray(createdMessage)) {
                    setMessages(prev => prev.some(row => row.id === createdMessage.id) ? prev : [...prev, createdMessage].slice(-100));
                }
            } else {
                showAlert({ title: 'Message not sent', message: res?.error || 'Please try again.' });
            }
        } catch {
            showAlert({ title: 'Message not sent', message: 'Please try again.' });
        } finally {
            setSending(false);
        }
    };

    return (
        <SwipeableSheet visible={visible} onClose={onClose}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.sheetContent}
            >
                {/* HEADER */}
                <View style={styles.header}>
                    <Text style={styles.title}>Caregiver Notes & Chat</Text>
                    <Text style={styles.subtitle}>Keep other caregivers in the loop</Text>
                    <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                        <Icon name="close" size={22} color={colors.grey6A} />
                    </TouchableOpacity>
                </View>

                {/* MESSAGES LIST */}
                <FlatList
                    keyboardShouldPersistTaps="handled"
                    ref={flatListRef}
                    data={messages}
                    keyExtractor={(item) => item.id.toString()}
                    contentContainerStyle={styles.listContainer}
                    showsVerticalScrollIndicator={false}
                    onContentSizeChange={() => {
                        if (messages.length > 0) {
                            flatListRef.current?.scrollToEnd({ animated: true });
                        }
                    }}
                    renderItem={({ item }) => {
                        const isMe = item.userId === user?.id;
                        const senderLabel = isMe ? 'You' : (item.userName || 'Caregiver');
                        const sentAtLabel = moment(item.createdAt).format('DD MMM, hh:mm A');
                        return (
                            <View style={[styles.messageRow, isMe ? styles.myMessageRow : styles.otherMessageRow]}>
                                <View style={[styles.bubble, isMe ? styles.myBubble : styles.otherBubble]}>
                                    <View style={styles.metaRow}>
                                        <Text style={[styles.senderName, isMe ? styles.mySenderName : styles.otherSenderName]}>
                                            {senderLabel}
                                        </Text>
                                        <Text style={[styles.timeText, isMe ? styles.myTimeText : styles.otherTimeText]}>
                                            {sentAtLabel}
                                        </Text>
                                    </View>
                                    <Text style={[styles.messageText, isMe ? styles.myMessageText : styles.otherMessageText]}>
                                        {item.message}
                                    </Text>
                                </View>
                            </View>
                        );
                    }}
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Icon name="message-outline" size={48} color={colors.greyD1} />
                            <Text style={styles.emptyText}>No messages yet.</Text>
                            <Text style={styles.emptySubText}>Post updates about feeds, sleep, or medicine doses here.</Text>
                        </View>
                    }
                />

                {/* INPUT BAR */}
                {canSend ? <View style={styles.inputBar}>
                    <TextInput
                        style={styles.input}
                        placeholder="Type a message..."
                        placeholderTextColor={colors.grey6A}
                        editable={!sending}
                        value={text}
                        onChangeText={setText}
                        multiline
                    />
                    <TouchableOpacity 
                        style={[styles.sendBtn, !text.trim() && styles.sendBtnDisabled]} 
                        onPress={handleSend}
                        disabled={!text.trim() || sending}
                    >
                        {sending ? (
                            <ActivityIndicator size="small" color={colors.whiteFF} />
                        ) : (
                            <Icon name="send" size={20} color={colors.whiteFF} />
                        )}
                    </TouchableOpacity>
                </View> : <Text style={styles.subtitle}>View only. Editors can send messages.</Text>}
            </KeyboardAvoidingView>
        </SwipeableSheet>
    );
}

const styles = StyleSheet.create({
    sheetContent: {
        height: hp(450),
        backgroundColor: colors.whiteFF,
    },
    header: {
        paddingHorizontal: wp(20),
        paddingVertical: hp(12),
        borderBottomWidth: 1,
        borderBottomColor: colors.greyE8,
        position: 'relative',
    },
    title: {
        fontSize: fonts.size.font16,
        fontFamily: fonts.type.semiBold,
        color: colors.black07,
    },
    subtitle: {
        fontSize: fonts.size.font11,
        color: colors.grey6A,
        marginTop: hp(2),
    },
    closeBtn: {
        position: 'absolute',
        right: wp(16),
        top: hp(12),
    },
    listContainer: {
        paddingHorizontal: wp(20),
        paddingVertical: hp(16),
        flexGrow: 1,
    },
    messageRow: {
        flexDirection: 'row',
        marginBottom: hp(12),
        width: '100%',
    },
    myMessageRow: {
        justifyContent: 'flex-end',
    },
    otherMessageRow: {
        justifyContent: 'flex-start',
    },
    bubble: {
        maxWidth: '75%',
        paddingHorizontal: wp(14),
        paddingVertical: hp(10),
        borderRadius: 16,
        elevation: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    myBubble: {
        backgroundColor: colors.blueTheme,
        borderBottomRightRadius: 2,
    },
    otherBubble: {
        backgroundColor: '#F3F4F6',
        borderBottomLeftRadius: 2,
    },
    senderName: {
        fontSize: fonts.size.font11,
        fontFamily: fonts.type.bold,
    },
    mySenderName: {
        color: colors.whiteFF,
    },
    otherSenderName: {
        color: colors.blueTheme,
    },
    messageText: {
        fontSize: fonts.size.font13,
        fontFamily: fonts.type.regular,
        lineHeight: hp(18),
        marginTop: hp(4),
    },
    myMessageText: {
        color: colors.whiteFF,
    },
    otherMessageText: {
        color: colors.black34,
    },
    timeText: {
        fontSize: fonts.size.font9,
    },
    myTimeText: {
        color: 'rgba(255, 255, 255, 0.7)',
    },
    otherTimeText: {
        color: colors.grey6A,
    },
    metaRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        columnGap: wp(10),
    },
    inputBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: wp(16),
        paddingVertical: hp(12),
        borderTopWidth: 1,
        borderTopColor: colors.greyE8,
        backgroundColor: colors.whiteFF,
    },
    input: {
        flex: 1,
        backgroundColor: '#F3F4F6',
        borderRadius: 20,
        paddingHorizontal: wp(16),
        paddingVertical: hp(8),
        maxHeight: hp(80),
        fontSize: fonts.size.font13,
        color: colors.black34,
    },
    sendBtn: {
        width: wp(36),
        height: wp(36),
        borderRadius: wp(18),
        backgroundColor: colors.blueTheme,
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: wp(12),
    },
    sendBtnDisabled: {
        backgroundColor: colors.greyD1,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: hp(40),
    },
    emptyText: {
        fontSize: fonts.size.font14,
        fontFamily: fonts.type.semiBold,
        color: colors.black34,
        marginTop: hp(12),
    },
    emptySubText: {
        fontSize: fonts.size.font11,
        color: colors.grey6A,
        textAlign: 'center',
        marginTop: hp(4),
        paddingHorizontal: wp(40),
    },
});
