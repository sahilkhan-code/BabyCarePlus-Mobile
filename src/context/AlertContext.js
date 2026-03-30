import React, { createContext, useContext, useState, useEffect } from 'react';
import eventBus from '../utils/eventBus';

const AlertContext = createContext();

export const AlertProvider = ({ children }) => {
    const [alert, setAlert] = useState({
        visible: false,
        title: '',
        message: '',
        confirmText: 'OK',
        cancelText: 'Cancel',
        isConfirmation: false,
        onConfirm: null,
        onCancel: null,
    });

    const showAlert = (options) => {
        setAlert({
            visible: true,
            title: options.title || '',
            message: options.message || '',
            confirmText: options.confirmText || 'OK',
            cancelText: options.cancelText || 'Cancel',
            isConfirmation: options.isConfirmation || false,
            onConfirm: options.onConfirm || null,
            onCancel: options.onCancel || null,
        });
    };

    const hideAlert = () => {
        setAlert(prev => ({ ...prev, visible: false }));
    };

    const handleConfirm = () => {
        if (alert.onConfirm) alert.onConfirm();
        hideAlert();
    };

    const handleCancel = () => {
        if (alert.onCancel) alert.onCancel();
        hideAlert();
    };

    useEffect(() => {
        const show = (options) => showAlert(options);
        const hide = () => hideAlert();

        eventBus.on('SHOW_ALERT', show);
        eventBus.on('HIDE_ALERT', hide);

        return () => {
            eventBus.off('SHOW_ALERT', show);
            eventBus.off('HIDE_ALERT', hide);
        };
    }, []);

    return (
        <AlertContext.Provider value={{ showAlert, hideAlert, alert, handleConfirm, handleCancel }}>
            {children}
        </AlertContext.Provider>
    );
};

export const useAlert = () => useContext(AlertContext);

export const showAlert = (options) => eventBus.emit('SHOW_ALERT', options);
export const hideAlert = () => eventBus.emit('HIDE_ALERT');
