import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import API from '../../api';
import AppInput from '../Common/AppInput';
import { showAlert } from '../../context/AlertContext';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';
import { hp, wp } from '../Common/HeightWidthRation';

const ROLE_OPTIONS = ['VIEWER', 'EDITOR'];

export default function CollaborationModal({
  visible,
  onClose,
  child,
  currentUserId,
  onUpdated,
}) {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('VIEWER');
  const [inviteToken, setInviteToken] = useState('');

  const canManage = child?.accessRole === 'OWNER';

  const loadMembers = useCallback(async () => {
    if (!child?.id) return;
    setLoading(true);
    try {
      const res = await API.children.members(child.id);
      if (res.success) {
        const rows = Array.isArray(res?.data?.data) ? res.data.data : [];
        setMembers(rows);
      } else {
        showAlert({ title: 'Error', message: res.error || 'Failed to load members' });
      }
    } catch {
      showAlert({ title: 'Error', message: 'Failed to load members' });
    } finally {
      setLoading(false);
    }
  }, [child?.id]);

  useEffect(() => {
    if (!visible) return;
    loadMembers();
  }, [visible, loadMembers]);

  const inviteMember = async () => {
    if (!canManage) return;
    const email = String(inviteEmail || '').trim().toLowerCase();
    if (!email) {
      showAlert({ title: 'Validation', message: 'Email is required' });
      return;
    }
    const res = await API.children.invite(child.id, { email, role: inviteRole });
    if (res.success) {
      setInviteEmail('');
      showAlert({ title: 'Invite sent', message: 'Invite email sent successfully.' });
      loadMembers();
      onUpdated?.();
    } else {
      showAlert({ title: 'Invite failed', message: res.error || 'Failed to send invite' });
    }
  };

  const acceptToken = async () => {
    const token = String(inviteToken || '').trim();
    if (!token) {
      showAlert({ title: 'Validation', message: 'Invite token is required' });
      return;
    }

    const res = await API.children.acceptInvite(token);
    if (res.success) {
      setInviteToken('');
      showAlert({ title: 'Joined', message: 'Invite accepted successfully.' });
      await onUpdated?.({ selectChildId: res?.data?.data?.childId });
      await loadMembers();
    } else {
      showAlert({ title: 'Accept failed', message: res.error || 'Failed to accept invite' });
    }
  };

  const updateRole = async (memberUserId, nextRole) => {
    const res = await API.children.updateMemberRole(child.id, memberUserId, { role: nextRole });
    if (res.success) {
      loadMembers();
    } else {
      showAlert({ title: 'Error', message: res.error || 'Failed to update role' });
    }
  };

  const removeMember = async (memberUserId) => {
    showAlert({
      title: 'Remove member?',
      message: 'This user will lose access to this child.',
      isConfirmation: true,
      confirmText: 'Remove',
      onConfirm: async () => {
        const res = await API.children.removeMember(child.id, memberUserId);
        if (res.success) {
          loadMembers();
        } else {
          showAlert({ title: 'Error', message: res.error || 'Failed to remove member' });
        }
      },
    });
  };

  const memberRows = useMemo(
    () =>
      (members || []).map((m) => ({
        ...m,
        isSelf: Number(m?.user?.id) === Number(currentUserId),
      })),
    [members, currentUserId],
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <Text style={styles.title}>Collaboration</Text>
          <Text style={styles.subtitle}>
            Child: {child?.name || 'N/A'} ({child?.accessRole || 'VIEWER'})
          </Text>

          <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
            {canManage ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Invite Member</Text>
                <AppInput
                  label="Email"
                  placeholder="family@email.com"
                  value={inviteEmail}
                  onChangeText={setInviteEmail}
                />
                <View style={styles.roleRow}>
                  {ROLE_OPTIONS.map((role) => (
                    <TouchableOpacity
                      key={role}
                      style={[styles.roleChip, inviteRole === role && styles.roleChipActive]}
                      onPress={() => setInviteRole(role)}
                    >
                      <Text style={[styles.roleChipText, inviteRole === role && styles.roleChipTextActive]}>
                        {role}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TouchableOpacity style={styles.primaryBtn} onPress={inviteMember}>
                  <Text style={styles.primaryBtnText}>Send Invite</Text>
                </TouchableOpacity>
              </View>
            ) : null}

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Accept Invite Token</Text>
              <AppInput
                label="Token"
                placeholder="Paste invite token"
                value={inviteToken}
                onChangeText={setInviteToken}
              />
              <TouchableOpacity style={styles.primaryBtn} onPress={acceptToken}>
                <Text style={styles.primaryBtnText}>Accept Invite</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Members</Text>
              {loading ? <Text style={styles.loadingText}>Loading...</Text> : null}
              {!loading && memberRows.length === 0 ? (
                <Text style={styles.loadingText}>No members found</Text>
              ) : null}
              {memberRows.map((m) => (
                <View key={`${m.childId}-${m.user?.id}`} style={styles.memberRow}>
                  <View style={styles.memberInfo}>
                    <Text style={styles.memberName}>{m.user?.name || m.user?.email}</Text>
                    <Text style={styles.memberMeta}>
                      {m.user?.email} • {m.role}
                      {m.isSelf ? ' • You' : ''}
                    </Text>
                  </View>

                  {canManage && !m.isSelf && m.role !== 'OWNER' ? (
                    <View style={styles.memberActions}>
                      <TouchableOpacity
                        style={styles.smallBtn}
                        onPress={() => updateRole(m.user.id, m.role === 'EDITOR' ? 'VIEWER' : 'EDITOR')}
                      >
                        <Text style={styles.smallBtnText}>
                          {m.role === 'EDITOR' ? 'Make Viewer' : 'Make Editor'}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.smallBtn, styles.removeBtn]}
                        onPress={() => removeMember(m.user.id)}
                      >
                        <Text style={[styles.smallBtnText, styles.removeText]}>Remove</Text>
                      </TouchableOpacity>
                    </View>
                  ) : null}
                </View>
              ))}
            </View>
          </ScrollView>

          <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
            <Text style={styles.cancelText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: hp(14),
  },
  modal: {
    backgroundColor: colors.whiteFF,
    borderRadius: 14,
    maxHeight: hp(620),
    padding: hp(14),
  },
  title: {
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font18,
    color: colors.black07,
  },
  subtitle: {
    marginTop: hp(4),
    color: colors.grey71,
    fontSize: fonts.size.font12,
  },
  body: {
    marginTop: hp(10),
  },
  bodyContent: {
    paddingBottom: hp(10),
  },
  section: {
    borderWidth: 1,
    borderColor: colors.greyD1,
    borderRadius: 10,
    padding: hp(10),
    marginBottom: hp(10),
  },
  sectionTitle: {
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font14,
    marginBottom: hp(8),
    color: colors.black07,
  },
  roleRow: {
    flexDirection: 'row',
    marginTop: hp(6),
  },
  roleChip: {
    borderWidth: 1,
    borderColor: colors.greyD1,
    borderRadius: 999,
    paddingHorizontal: wp(12),
    paddingVertical: hp(6),
    marginRight: wp(8),
  },
  roleChipActive: {
    backgroundColor: colors.blueTheme,
    borderColor: colors.blueTheme,
  },
  roleChipText: {
    fontSize: fonts.size.font12,
    color: colors.black07,
  },
  roleChipTextActive: {
    color: colors.whiteFF,
    fontFamily: fonts.type.semiBold,
  },
  primaryBtn: {
    marginTop: hp(10),
    backgroundColor: colors.blueTheme,
    borderRadius: 10,
    height: hp(40),
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryBtnText: {
    color: colors.whiteFF,
    fontFamily: fonts.type.semiBold,
  },
  loadingText: {
    color: colors.grey71,
    fontSize: fonts.size.font12,
  },
  memberRow: {
    borderTopWidth: 1,
    borderTopColor: colors.greyD1,
    paddingVertical: hp(10),
  },
  memberInfo: {
    marginBottom: hp(6),
  },
  memberName: {
    color: colors.black07,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font14,
  },
  memberMeta: {
    color: colors.grey71,
    fontSize: fonts.size.font12,
  },
  memberActions: {
    flexDirection: 'row',
  },
  smallBtn: {
    borderWidth: 1,
    borderColor: colors.blueTheme,
    borderRadius: 8,
    paddingHorizontal: wp(10),
    paddingVertical: hp(6),
    marginRight: wp(8),
  },
  smallBtnText: {
    color: colors.blueTheme,
    fontSize: fonts.size.font11,
    fontFamily: fonts.type.medium,
  },
  removeBtn: {
    borderColor: colors.redCancel,
  },
  removeText: {
    color: colors.redCancel,
  },
  cancelBtn: {
    marginTop: hp(6),
    height: hp(40),
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelText: {
    color: colors.redCancel,
    fontFamily: fonts.type.semiBold,
  },
});
