import AsyncStorage from "@react-native-async-storage/async-storage";
import API from "../api";

const STORAGE_KEY = "BABY_WEEKS_DATA";

/**
 * Fetch baby weeks once → store locally
 */
export const loadBabyWeeks = async () => {
    try {
        // 🔹 check local cache
        const stored = await AsyncStorage.getItem(STORAGE_KEY);

        if (stored) {
            return JSON.parse(stored);
        }

        const res = await API.babyWeeksData.get();

        const data = res?.data?.data || res?.data || [];

        if (!Array.isArray(data)) {
            return [];
        }

        // 🔹 save locally
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));

        return data;

    } catch (err) {
        return [];
    }
};

/**
 * Clear cache when child changes
 */
export const clearBabyWeeksCache = async () => {
    try {
        await AsyncStorage.removeItem(STORAGE_KEY);
    } catch (e) {
    }
};