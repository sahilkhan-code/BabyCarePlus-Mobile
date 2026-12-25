import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    View,
    Text,
    FlatList,
    StyleSheet,
    RefreshControl,
    TouchableOpacity,
    Modal,
    ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useIsFocused } from '@react-navigation/native';
import { AuthContext } from '../../context/AuthContext';
import eventBus from '../../utils/eventBus';
import API from '../../api';
import AppInput from '../../components/Common/AppInput';
import { showAlert } from '../../context/AlertContext';
import { useAppTheme } from '../../context/AppThemeContext';
import { hp, wp } from '../../components/Common/HeightWidthRation';
import fonts from '../../theme/fonts';
import CardSkeleton from '../../components/Common/CardSkeleton';

const ROLE_OPTIONS = ['VIEWER', 'EDITOR'];

function InviteModal({ visible, onClose, child, onUpdated }) {
    const { colors } = useAppTheme();
    const [email, setEmail] = useState('');
    const [role, setRole] = useState('VIEWER');
    const [sending, setSending] = useState(false);

    const handleInvite = async () => {
        const trimmed = String(email || '').trim().toLowerCase();
        if (!trimmed) {
            showAlert({ title: 'Validation', message: 'Email is required' });
            return;
        }
        setSending(true);
        const res = await API.children.invite(child.id, { email: trimmed, role });
        setSending(false);
        if (res.success) {
            setEmail('');
            showAlert({ title: 'Invite sent', message: 'Invite email sent successfully.' });
            onUpdated?.();
            onClose();
        } else {
            showAlert({ title: 'Invite failed', message: res.error || 'Failed to send invite' });
        }
    };

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <View style={overlayStyles.overlay}>
                <View style={[overlayStyles.modal, { backgroundColor: colors.whiteFF }]}>
                    <Text style={[overlayStyles.title, { color: colors.black07 }]}>Invite to {child?.name}</Text>

                    <AppInput
                        label="Email"
                        placeholder="caretaker@email.com"
                        value={email}
                        onChangeText={setEmail}
                        keyboardType="email-address"
                        autoCapitalize="none"
                    />

                    <Text style={[overlayStyles.label, { color: colors.black07 }]}>Role</Text>
                    <View style={overlayStyles.roleRow}>
                        {ROLE_OPTIONS.map((r) => (
                            <TouchableOpacity
                                key={r}
                                style={[
                                    overlayStyles.roleChip,
                                    role === r && { backgroundColor: colors.blueTheme, borderColor: colors.blueTheme },
                                ]}
                                onPress={() => setRole(r)}
                            >
                                <Text
                                    style={[
                                        overlayStyles.roleChipText,
                                        { color: role === r ? colors.whiteFF : colors.black07 },
                                    ]}
                                >
                                    {r}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <View style={overlayStyles.btnRow}>
                        <TouchableOpacity
                            style={[overlayStyles.btn, { backgroundColor: colors.blueTheme }]}
                            onPress={handleInvite}
                            disabled={sending}
                        >
                            <Text style={overlayStyles.btnText}>{sending ? 'Sending...' : 'Send Invite'}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[overlayStyles.btn, overlayStyles.cancelBtn]} onPress={onClose}>
                            <Text style={[overlayStyles.btnText, { color: colors.redCancel }]}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const overlayStyles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        padding: hp(14),
    },
    modal: {
        borderRadius: 14,
        padding: hp(20),
    },
    title: {
        fontFamily: fonts.type.semiBold,
        fontSize: fonts.size.font18,
        marginBottom: hp(16),
    },
    label: {
        fontFamily: fonts.type.semiBold,
        fontSize: fonts.size.font14,
        marginTop: hp(12),
        marginBottom: hp(6),
    },
    roleRow: {
        flexDirection: 'row',
        marginBottom: hp(16),
    },
    roleChip: {
        borderWidth: 1,
        borderColor: '#ccc',
        borderRadius: 999,
        paddingHorizontal: wp(16),
        paddingVertical: hp(8),
        marginRight: wp(10),
    },
    roleChipText: {
        fontSize: fonts.size.font13,
        fontFamily: fonts.type.semiBold,
    },
    btnRow: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        marginTop: hp(8),
    },
    btn: {
        borderRadius: 10,
        paddingHorizontal: wp(20),
        paddingVertical: hp(10),
        marginLeft: wp(10),
    },
    btnText: {
        color: '#fff',
        fontFamily: fonts.type.semiBold,
        fontSize: fonts.size.font14,
    },
    cancelBtn: {
        backgroundColor: 'transparent',
    },
});

/* ===================== MAIN SCREEN ===================== */

export default function CaretakersScreen() {
    const { colors } = useAppTheme();
    const { user, activeChild, switchChild } = React.useContext(AuthContext);
    const isFocused = useIsFocused();

    const [children, setChildren] = useState([]);
    const [loading, setLoading] = useState(false);
    const [membersMap, setMembersMap] = useState({});
    const [expandedChild, setExpandedChild] = useState(null);
    const [showInviteModal, setShowInviteModal] = useState(false);
    const [inviteTargetChild, setInviteTargetChild] = useState(null);
    const [acceptToken, setAcceptToken] = useState('');
    const [accepting, setAccepting] = useState(false);

    const fetchChildren = useCallback(async (joinedId) => {
        setLoading(true);
        try {
            const res = await API.children.list();
            if (res.success) {
                const rows = Array.isArray(res.data) ? res.data : [];
                setChildren(rows);
                if (typeof joinedId === 'number') {
                    eventBus.emit('CHILDREN_UPDATED', { children: rows });
                    if (!activeChild) await switchChild(rows.find(row => row.id === joinedId) || null);
                }
            } else {
                showAlert({ title: 'Error', message: res.error || 'Failed to load children' });
            }
        } catch {
            showAlert({ title: 'Error', message: 'Failed to load children' });
        } finally {
            setLoading(false);
        }
    }, [activeChild, switchChild]);

    useEffect(() => {
        if (isFocused) fetchChildren();
    }, [isFocused, fetchChildren]);

    const loadMembers = useCallback(async (childId) => {
        try {
            const res = await API.children.members(childId);
            if (res.success) {
                const rows = Array.isArray(res?.data?.data) ? res.data.data : [];
                setMembersMap((prev) => ({ ...prev, [childId]: rows }));
            } else {
                showAlert({ title: 'Members unavailable', message: res.error || 'Try again.' });
            }
        } catch {
            showAlert({ title: 'Members unavailable', message: 'Try again.' });
        }
    }, []);

    const handleToggleExpand = (childId) => {
        if (expandedChild === childId) {
            setExpandedChild(null);
        } else {
            setExpandedChild(childId);
            loadMembers(childId);
        }
    };

    const handleInviteClick = (child) => {
        setInviteTargetChild(child);
        setShowInviteModal(true);
    };

    const handleAcceptToken = async () => {
        const token = String(acceptToken || '').trim();
        if (!token) {
            showAlert({ title: 'Validation', message: 'Please paste an invite token' });
            return;
        }
        setAccepting(true);
        const res = await API.children.acceptInvite(token);
        setAccepting(false);
        if (res.success) {
            setAcceptToken('');
            showAlert({ title: 'Joined', message: 'Invite accepted successfully.' });
            await fetchChildren(res?.data?.data?.childId);
            if (res?.data?.data?.childId) {
                await loadMembers(res.data.data.childId);
            }
        } else {
            showAlert({ title: 'Accept failed', message: res.error || 'Failed to accept invite' });
        }
    };

    const handleUpdateRole = async (childId, memberUserId, nextRole) => {
        const res = await API.children.updateMemberRole(childId, memberUserId, { role: nextRole });
        if (res.success) {
            loadMembers(childId);
        } else {
            showAlert({ title: 'Error', message: res.error || 'Failed to update role' });
        }
    };

    const handleRemoveMember = (childId, memberUserId, memberName) => {
        showAlert({
            title: 'Remove member?',
            message: `${memberName} will lose access to this child.`,
            isConfirmation: true,
            confirmText: 'Remove',
            onConfirm: async () => {
                const res = await API.children.removeMember(childId, memberUserId);
                if (res.success) {
                    loadMembers(childId);
                } else {
                    showAlert({ title: 'Error', message: res.error || 'Failed to remove member' });
                }
            },
        });
    };

    const isOwner = (child) => child?.accessRole === 'OWNER';

    const renderMemberItem = (member, child) => {
        const isSelf = Number(member?.user?.id) === Number(user?.id);
        const canManage = isOwner(child) && !isSelf && member.role !== 'OWNER';

        return (
            <View key={`${member.childId}-${member.user?.id}`} style={[memberStyles.row, { borderBottomColor: colors.greyD1 }]}>
                <View style={memberStyles.info}>
                    <Text style={[memberStyles.name, { color: colors.black07 }]}>
                        {member.user?.name || member.user?.email || 'Unknown'}
                        {isSelf ? ' (You)' : ''}
                    </Text>
                    <Text style={[memberStyles.email, { color: colors.grey71 }]}>
                        {member.user?.email} • {member.role}
                    </Text>
                </View>
                {canManage && (
                    <View style={memberStyles.actions}>
                        <TouchableOpacity
                            style={[memberStyles.smallBtn, { borderColor: colors.blueTheme }]}
                            onPress={() =>
                                handleUpdateRole(
                                    child.id,
                                    member.user.id,
                                    member.role === 'EDITOR' ? 'VIEWER' : 'EDITOR',
                                )
                            }
                        >
                            <Text style={[memberStyles.smallBtnText, { color: colors.blueTheme }]}>
                                {member.role === 'EDITOR' ? '→ Viewer' : '→ Editor'}
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[memberStyles.smallBtn, { borderColor: colors.redCancel }]}
                            onPress={() => handleRemoveMember(child.id, member.user.id, member.user?.name || member.user?.email)}
                        >
                            <Text style={[memberStyles.smallBtnText, { color: colors.redCancel }]}>Remove</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>
        );
    };

    const renderChildItem = ({ item: child }) => {
        const expanded = expandedChild === child.id;
        const members = membersMap[child.id] || [];
        const canManage = isOwner(child);

        return (
            <View style={[childStyles.card, { backgroundColor: colors.whiteFF, borderColor: colors.greyD1 }]}>
                {/* Child Header */}
                <TouchableOpacity style={childStyles.header} onPress={() => handleToggleExpand(child.id)}>
                    <View style={childStyles.headerInfo}>
                        <Text style={[childStyles.childName, { color: colors.black07 }]}>{child.name}</Text>
                        <Text style={[childStyles.childMeta, { color: colors.grey71 }]}>
                            {child.accessRole} • {members.length} member{members.length !== 1 ? 's' : ''}
                        </Text>
                    </View>
                    <View style={childStyles.headerActions}>
                        {canManage && (
                            <TouchableOpacity
                                style={[childStyles.inviteBtn, { backgroundColor: colors.blueTheme }]}
                                onPress={() => handleInviteClick(child)}
                            >
                                <Icon name="account-plus" size={18} color="#fff" />
                                <Text style={childStyles.inviteBtnText}>Invite</Text>
                            </TouchableOpacity>
                        )}
                        <Icon
                            name={expanded ? 'chevron-up' : 'chevron-down'}
                            size={24}
                            color={colors.grey71}
                        />
                    </View>
                </TouchableOpacity>

                {/* Expanded Members */}
                {expanded && (
                    <View style={childStyles.membersContainer}>
                        {members.length === 0 ? (
                            <Text style={[childStyles.emptyText, { color: colors.grey71 }]}>Loading members...</Text>
                        ) : (
                            members.map((m) => renderMemberItem(m, child))
                        )}
                    </View>
                )}
            </View>
        );
    };

    return (
        <View style={[styles.container, { backgroundColor: colors.backgroundF5F7 }]}>
            {/* Accept Invite Token Section */}
            <View style={[styles.acceptSection, { backgroundColor: colors.whiteFF, borderColor: colors.greyD1 }]}>
                <Text style={[styles.acceptTitle, { color: colors.black07 }]}>Have an invite token?</Text>
                <View style={styles.acceptRow}>
                    <View style={styles.acceptInput}>
                        <AppInput
                            placeholder="Paste invite token"
                            value={acceptToken}
                            onChangeText={setAcceptToken}
                        />
                    </View>
                    <TouchableOpacity
                        style={[styles.acceptBtn, { backgroundColor: colors.blueTheme }]}
                        onPress={handleAcceptToken}
                        disabled={accepting}
                    >
                        <Text style={styles.acceptBtnText}>{accepting ? '...' : 'Accept'}</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Children List */}
            {loading && children.length === 0 ? (
                <View style={styles.loadingContainer}>
                    {[1, 2].map((i) => <CardSkeleton key={i} />)}
                </View>
            ) : (
                <FlatList
                    data={children}
                    keyExtractor={(item) => item.id.toString()}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl
                            refreshing={loading}
                            onRefresh={fetchChildren}
                            colors={[colors.blueTheme]}
                        />
                    }
                    ListEmptyComponent={
                        <Text style={[styles.emptyText, { color: colors.grey71 }]}>
                            No children found. Add a child from Profile first.
                        </Text>
                    }
                    renderItem={renderChildItem}
                />
            )}

            {/* Invite Modal */}
            <InviteModal
                visible={showInviteModal}
                onClose={() => {
                    setShowInviteModal(false);
                    setInviteTargetChild(null);
                }}
                child={inviteTargetChild}
                onUpdated={() => {
                    if (inviteTargetChild) loadMembers(inviteTargetChild.id);
                }}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    acceptSection: {
        margin: hp(14),
        borderRadius: 12,
        borderWidth: 1,
        padding: hp(12),
    },
    acceptTitle: {
        fontFamily: fonts.type.semiBold,
        fontSize: fonts.size.font14,
        marginBottom: hp(8),
    },
    acceptRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    acceptInput: {
        flex: 1,
        marginRight: wp(10),
    },
    acceptBtn: {
        borderRadius: 10,
        paddingHorizontal: wp(20),
        paddingVertical: hp(12),
        justifyContent: 'center',
        alignItems: 'center',
    },
    acceptBtnText: {
        color: '#fff',
        fontFamily: fonts.type.semiBold,
        fontSize: fonts.size.font14,
    },
    loadingContainer: {
        padding: hp(14),
    },
    listContent: {
        paddingBottom: hp(20),
    },
    emptyText: {
        textAlign: 'center',
        marginTop: hp(40),
        fontFamily: fonts.type.regular,
        fontSize: fonts.size.font14,
    },
});

const childStyles = StyleSheet.create({
    card: {
        marginHorizontal: hp(14),
        marginBottom: hp(10),
        borderRadius: 12,
        borderWidth: 1,
        overflow: 'hidden',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: hp(14),
    },
    headerInfo: {
        flex: 1,
    },
    childName: {
        fontSize: fonts.size.font16,
        fontFamily: fonts.type.semiBold,
    },
    childMeta: {
        fontSize: fonts.size.font12,
        fontFamily: fonts.type.regular,
        marginTop: hp(2),
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    inviteBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 8,
        paddingHorizontal: wp(10),
        paddingVertical: hp(6),
        marginRight: wp(8),
    },
    inviteBtnText: {
        color: '#fff',
        fontSize: fonts.size.font12,
        fontFamily: fonts.type.semiBold,
        marginLeft: wp(4),
    },
    membersContainer: {
        paddingHorizontal: hp(14),
        paddingBottom: hp(10),
    },
    emptyText: {
        fontFamily: fonts.type.regular,
        fontSize: fonts.size.font12,
        textAlign: 'center',
        paddingVertical: hp(10),
    },
});

const memberStyles = StyleSheet.create({
    row: {
        borderTopWidth: 1,
        paddingVertical: hp(10),
    },
    info: {
        marginBottom: hp(6),
    },
    name: {
        fontSize: fonts.size.font14,
        fontFamily: fonts.type.semiBold,
    },
    email: {
        fontSize: fonts.size.font12,
        fontFamily: fonts.type.regular,
        marginTop: hp(2),
    },
    actions: {
        flexDirection: 'row',
    },
    smallBtn: {
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: wp(10),
        paddingVertical: hp(6),
        marginRight: wp(8),
    },
    smallBtnText: {
        fontSize: fonts.size.font11,
        fontFamily: fonts.type.medium,
    },
});