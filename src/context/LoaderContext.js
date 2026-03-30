import React, { createContext, useContext, useState, useEffect } from 'react';
import eventBus from '../utils/eventBus';

const LoaderContext = createContext();

export const LoaderProvider = ({ children }) => {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const showLoader = (text = '') => {
    setMessage(text);
    setLoading(true);
  };

  const hideLoader = () => {
    setLoading(false);
    setMessage('');
  };

  useEffect(() => {
    const show = (msg) => {
      setMessage(msg || 'Please wait...');
      setLoading(true);
    };
    const hide = () => {
      setLoading(false);
      setMessage('');
    };

    eventBus.on('SHOW_LOADER', show);
    eventBus.on('HIDE_LOADER', hide);

    return () => {
      eventBus.off('SHOW_LOADER', show);
      eventBus.off('HIDE_LOADER', hide);
    };
  }, []);

  return (
    <LoaderContext.Provider
      value={{ loading, message, showLoader, hideLoader }}
    >
      {children}
    </LoaderContext.Provider>
  );
};

export const useLoader = () => useContext(LoaderContext);
