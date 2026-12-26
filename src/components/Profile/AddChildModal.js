import React, { useEffect, useState } from 'react';
import {
    Modal,
    View,
    Text,
    TouchableOpacity,
    Image,
    StyleSheet,
    ScrollView,
} from 'react-native';

import AppInput from '../Common/AppInput';
import API from '../../api';
import AppDatePicker from '../Common/AppDatePicker';
import AppDropdown from '../Common/AppDropdown';
import { pickProfilePhoto } from '../../utils/pickProfilePhoto';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';
import { hp, wp } from '../Common/HeightWidthRation';
import images from '../../utils/images';
import { showAlert } from '../../context/AlertContext';
import resolveMediaUri from '../../utils/resolveMediaUri';

const genderOptions = [
    { label: 'Male', value: 'MALE' },
    { label: 'Female', value: 'FEMALE' },
    { label: 'Other', value: 'OTHER' },
];

export default function AddChildModal({
    visible,
    onClose,
    onAdded,
    editChild = null,
}) {
    const [name, setName] = useState('');
    const [gender, setGender] = useState('');
    const [dob, setDob] = useState('');
    const [profileImage, setProfileImage] = useState(null);
    const [existingImageUri, setExistingImageUri] = useState('');

    const [medicalId, setMedicalId] = useState('');
    const [insuranceNumber, setInsuranceNumber] = useState('');
    const [doctorName, setDoctorName] = useState('');
    const [doctorPhone, setDoctorPhone] = useState('');
    const [doctorAddress, setDoctorAddress] = useState('');

    useEffect(() => {
        if (editChild && visible) {
            setName(editChild.name || '');
            setGender((editChild.gender || '').toUpperCase());
            setDob(editChild.dateOfBirth?.split('T')[0] || '');
            setProfileImage(null);
            setExistingImageUri(
                editChild.profilePic
                    ? resolveMediaUri(editChild.profilePic)
                    : ''
            );
            setMedicalId(editChild.medicalId || '');
            setInsuranceNumber(editChild.insuranceNumber || '');
            setDoctorName(editChild.doctorName || '');
            setDoctorPhone(editChild.doctorPhone || '');
            setDoctorAddress(editChild.doctorAddress || '');
        }

        if (!editChild && visible) {
            resetForm();
        }
    }, [editChild, visible]);

    const resetForm = () => {
        setName('');
        setGender('');
        setDob('');
        setProfileImage(null);
        setExistingImageUri('');
        setMedicalId('');
        setInsuranceNumber('');
        setDoctorName('');
        setDoctorPhone('');
        setDoctorAddress('');
    };

    const pickImage = async () => {
      const photo = await pickProfilePhoto();
      if (photo) setProfileImage(photo);
    };

    const saveChild = async () => {
        if (!name || !gender || !dob) {
            showAlert({ title: 'Validation', message: 'All fields are required' });
            return;
        }

        try {
            const fields = {
                name, gender, dateOfBirth: dob, medicalId, insuranceNumber,
                doctorName, doctorPhone, doctorAddress,
            };
            const multipart = !!profileImage || !editChild;
            const data = multipart ? new FormData() : fields;
            if (multipart) {
                Object.entries(fields).forEach(([key, value]) => data.append(key, value || ''));
                if (profileImage) data.append('profilePic', profileImage);
            }
            const res = editChild
                ? await API.children.update(editChild.id, data, { multipart })
                : await API.children.add(data);

            if (res.success) {
                onAdded();
                handleOnClose();
            } else {
                showAlert({ title: 'Error', message: res.error || 'Failed to save child details' });
            }
        } catch (e) {
            showAlert({ title: 'Error', message: 'Something went wrong' });
        }
    };

    const handleOnClose = () => {
        resetForm();
        onClose();
    };

    return (
        <Modal visible={visible} transparent animationType="slide">
            <View style={styles.overlay}>
                <View style={styles.modal}>
                    <Text style={styles.title}>
                        {editChild ? 'Edit Child' : 'Add Child'}
                    </Text>

                    <ScrollView showsVerticalScrollIndicator={false} style={{ flexGrow: 0 }}>
                        {/* IMAGE PICKER */}
                        <View>
                            <TouchableOpacity onPress={pickImage} style={styles.avatarPicker}>
                                <Image
                                    source={
                                        profileImage
                                            ? { uri: profileImage.uri }
                                            : existingImageUri
                                                ? { uri: existingImageUri }
                                            : images.babyProfile
                                    }
                                    style={styles.avatar}
                                    resizeMode="contain"
                                />
                            </TouchableOpacity>
                            <TouchableOpacity onPress={pickImage}><Text style={styles.avatarText}>Add Photo</Text></TouchableOpacity>
                        </View>

                        <AppInput
                            placeholder="Child Name"
                            label="Child Name"
                            value={name}
                            onChangeText={setName}
                        />

                        <AppDropdown
                            title="Gender"
                            label="Gender"
                            value={gender}
                            options={genderOptions}
                            onChange={setGender}
                            sheetTitle="Select Gender"
                        />

                        <AppDatePicker
                            label="Date of Birth"
                            value={dob}
                            onChange={setDob}
                            maxDate={new Date().toISOString().split('T')[0]}
                            mode="dob"
                        />

                        <AppInput
                            placeholder="Medical ID / Record No."
                            label="Medical ID (Optional)"
                            value={medicalId}
                            onChangeText={setMedicalId}
                        />

                        <AppInput
                            placeholder="Insurance Plan / Policy No."
                            label="Insurance Number (Optional)"
                            value={insuranceNumber}
                            onChangeText={setInsuranceNumber}
                        />

                        <AppInput
                            placeholder="Pediatrician Name"
                            label="Doctor Name (Optional)"
                            value={doctorName}
                            onChangeText={setDoctorName}
                        />

                        <AppInput
                            placeholder="Doctor Phone Number"
                            label="Doctor Phone (Optional)"
                            value={doctorPhone}
                            onChangeText={setDoctorPhone}
                            keyboardType="phone-pad"
                        />

                        <AppInput
                            placeholder="Doctor Clinic Address"
                            label="Doctor Address (Optional)"
                            value={doctorAddress}
                            onChangeText={setDoctorAddress}
                            multiline
                        />
                    </ScrollView>

                    <View style={styles.footer}>
                        <TouchableOpacity style={styles.cancelBtn} onPress={handleOnClose}>
                            <Text style={styles.cancelText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.saveBtn} onPress={saveChild}>
                            <Text style={styles.saveText}>{editChild ? 'Update' : 'Add Child'}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        padding: hp(14),
        backgroundColor: 'rgba(0,0,0,0.5)',
    },

    modal: {
        backgroundColor: colors.whiteFF,
        padding: hp(20),
        borderRadius: 12,
        maxHeight: '85%',
    },

    title: {
        fontSize: fonts.size.font20,
        fontFamily: fonts.type.semiBold,
        marginBottom: hp(10),
    },

    avatarPicker: {
        width: wp(90),
        height: wp(90),
        borderRadius: wp(45),
        alignSelf: 'center',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },

    avatar: {
        width: wp(90),
        height: wp(90),
        borderRadius: wp(45),
        borderWidth: 1,
        borderColor: colors.greyD1,
    },
    avatarText: {
        textAlign: 'center',
        fontFamily: fonts.type.regular,
        fontSize: fonts.size.font12,
        height: hp(20),
        backgroundColor: colors.blueTheme,
        marginTop: hp(-10),
        width: wp(90),
        alignSelf: 'center',
        color: colors.whiteFF,
        textAlignVertical: 'center',
        borderRadius: wp(50)
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: hp(20),
    },
    cancelBtn: {
        flex: 1,
        marginRight: wp(12),
        height: hp(48),
        justifyContent: 'center',
        alignItems: 'center',
    },
    cancelText: {
        fontSize: fonts.size.font14,
        color: colors.redCancel,
        fontFamily: fonts.type.bold,
    },
    saveBtn: {
        flex: 2,
        height: hp(48),
        backgroundColor: colors.blueTheme,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: colors.blueTheme,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
        elevation: 6,
    },
    saveText: {
        fontSize: fonts.size.font14,
        color: colors.whiteFF,
        fontFamily: fonts.type.bold,
    },
});
