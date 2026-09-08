import { Alert, SafePlace, SafetyStep } from "./types";

export const alerts: Alert[] = [
  {
    id: "flood-001",
    type: "Flood",
    level: "Critical",
    title: "Flash Flood Warning",
    message:
      "Heavy rainfall may cause rapid water-level rise in low-lying areas.",
    location: "Yamuna River Basin",
    distance: "2.4 km away",
    issuedAt: "10 minutes ago",
    expiresAt: "Today, 8:00 PM",
    action: "Move to higher ground immediately.",
    icon: "🌊",
  },
  {
    id: "heat-001",
    type: "Extreme Heat",
    level: "Warning",
    title: "Extreme Heat Alert",
    message:
      "Very high temperatures are expected in your area today.",
    location: "Delhi NCR",
    distance: "Your area",
    issuedAt: "35 minutes ago",
    expiresAt: "Today, 6:00 PM",
    action: "Stay indoors and keep hydrated.",
    icon: "☀️",
  },
  {
    id: "cyclone-001",
    type: "Cyclone",
    level: "Watch",
    title: "Cyclone Watch",
    message:
      "Weather conditions are being monitored for possible cyclone activity.",
    location: "Northern India",
    distance: "Regional",
    issuedAt: "1 hour ago",
    expiresAt: "Tomorrow",
    action: "Keep emergency supplies ready.",
    icon: "🌀",
  },
];

export const safePlaces: SafePlace[] = [
  {
    id: "safe-001",
    name: "Community Relief Centre",
    type: "Emergency Shelter",
    address: "Near Civil Lines",
    distance: "1.2 km",
    capacity: "120 people",
    available: true,
    icon: "🏠",
  },
  {
    id: "safe-002",
    name: "Government School Shelter",
    type: "Temporary Shelter",
    address: "Model Town",
    distance: "2.1 km",
    capacity: "250 people",
    available: true,
    icon: "🏫",
  },
  {
    id: "safe-003",
    name: "District Hospital",
    type: "Medical Facility",
    address: "Civil Lines",
    distance: "3.4 km",
    capacity: "Emergency Services",
    available: true,
    icon: "🏥",
  },
];

export const safetyGuides: Record<string, SafetyStep[]> = {
  Flood: [
    {
      id: "f1",
      title: "Move to higher ground",
      description:
        "Leave low-lying areas and move toward a safer elevated location.",
      icon: "⛰️",
    },
    {
      id: "f2",
      title: "Avoid moving water",
      description:
        "Do not walk or drive through flooded roads or flowing water.",
      icon: "🚫",
    },
    {
      id: "f3",
      title: "Keep your phone charged",
      description:
        "Keep your phone available for emergency alerts and communication.",
      icon: "🔋",
    },
    {
      id: "f4",
      title: "Follow official alerts",
      description:
        "Monitor verified emergency instructions and evacuation notices.",
      icon: "📢",
    },
  ],

  "Extreme Heat": [
    {
      id: "h1",
      title: "Stay in a cool place",
      description:
        "Avoid unnecessary outdoor activity during peak heat.",
      icon: "🏠",
    },
    {
      id: "h2",
      title: "Drink water regularly",
      description:
        "Keep drinking water throughout the day.",
      icon: "💧",
    },
    {
      id: "h3",
      title: "Avoid direct sunlight",
      description:
        "Use shade or an indoor location when possible.",
      icon: "☀️",
    },
    {
      id: "h4",
      title: "Check on others",
      description:
        "Make sure children, older adults and vulnerable people are okay.",
      icon: "👥",
    },
  ],

  Cyclone: [
    {
      id: "c1",
      title: "Stay indoors",
      description:
        "Remain inside a strong building and away from windows.",
      icon: "🏠",
    },
    {
      id: "c2",
      title: "Secure loose objects",
      description:
        "Move loose outdoor objects to a safer location if it is safe to do so.",
      icon: "📦",
    },
    {
      id: "c3",
      title: "Keep emergency supplies ready",
      description:
        "Keep water, food, medicines and essential items accessible.",
      icon: "🎒",
    },
    {
      id: "c4",
      title: "Follow evacuation instructions",
      description:
        "Leave when official authorities instruct you to evacuate.",
      icon: "📢",
    },
  ],

  Earthquake: [
    {
      id: "e1",
      title: "Drop, Cover and Hold",
      description:
        "Protect yourself under sturdy furniture until shaking stops.",
      icon: "🛡️",
    },
    {
      id: "e2",
      title: "Stay away from windows",
      description:
        "Move away from glass and objects that could fall.",
      icon: "🪟",
    },
    {
      id: "e3",
      title: "Check your surroundings",
      description:
        "After shaking stops, carefully assess the area before moving.",
      icon: "🔎",
    },
    {
      id: "e4",
      title: "Follow official instructions",
      description:
        "Listen for verified emergency information and evacuation guidance.",
      icon: "📢",
    },
  ],
};