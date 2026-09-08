import AsyncStorage from "@react-native-async-storage/async-storage";

const KEYS = {
  USER: "@resq_user",
  SETTINGS: "@resq_settings",
  OFFLINE: "@resq_offline",
  SAFE_STATUS: "@resq_safe_status",
};

export async function saveUser(user: any) {
  await AsyncStorage.setItem(KEYS.USER, JSON.stringify(user));
}

export async function getUser() {
  const value = await AsyncStorage.getItem(KEYS.USER);
  return value ? JSON.parse(value) : null;
}

export async function clearUser() {
  await AsyncStorage.removeItem(KEYS.USER);
}

export async function saveSettings(settings: any) {
  await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
}

export async function getSettings() {
  const value = await AsyncStorage.getItem(KEYS.SETTINGS);
  return value ? JSON.parse(value) : null;
}

export async function setOfflineMode(value: boolean) {
  await AsyncStorage.setItem(KEYS.OFFLINE, JSON.stringify(value));
}

export async function getOfflineMode() {
  const value = await AsyncStorage.getItem(KEYS.OFFLINE);
  return value ? JSON.parse(value) : false;
}

export async function setSafeStatus(value: "safe" | "help") {
  await AsyncStorage.setItem(KEYS.SAFE_STATUS, value);
}

export async function getSafeStatus() {
  return await AsyncStorage.getItem(KEYS.SAFE_STATUS);
}