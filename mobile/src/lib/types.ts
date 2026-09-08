export type HazardType =
  | "Flood"
  | "Cyclone"
  | "Extreme Heat"
  | "Earthquake";

export type AlertLevel = "Critical" | "Warning" | "Watch" | "Advisory";

export interface Alert {
  id: string;
  type: HazardType;
  level: AlertLevel;
  title: string;
  message: string;
  location: string;
  distance: string;
  issuedAt: string;
  expiresAt: string;
  action: string;
  icon: string;
}

export interface SafePlace {
  id: string;
  name: string;
  type: string;
  address: string;
  distance: string;
  capacity: string;
  available: boolean;
  icon: string;
}

export interface SafetyStep {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export interface UserProfile {
  name: string;
  phone: string;
  location: string;
  language: "English" | "Hindi";
  largeText: boolean;
  highContrast: boolean;
  batterySaver: boolean;
}