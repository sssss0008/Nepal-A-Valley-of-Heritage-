export type TimeOfDay = 'dawn' | 'noon' | 'sunset' | 'night';

export type GameMode = 'title' | 'playing' | 'paused' | 'victory';

export interface LandmarkDef {
  id: string;
  name: string;
  nepaliName: string;
  region: string;
  x: number;
  z: number;
  radius: number;
  elevationLabel: string;
  shortLore: string;
  heritageDetail: string;
  culturalFacts: string[];
}

export interface GuideNpcDef {
  id: string;
  name: string;
  role: string;
  region: string;
  x: number;
  z: number;
  facing: number;
  robeColor: number;
  accentColor: number;
  hatType: 'dhaka' | 'monk' | 'sherpa' | 'shawl';
  greeting: string;
  lore: string;
  topicTitle: string;
}

export interface RelicDef {
  id: string;
  label: string;
  x: number;
  z: number;
  yOffset?: number;
  region: string;
}

export interface PrayerWheelBankDef {
  id: string;
  label: string;
  x: number;
  z: number;
  angle: number;
  count: number;
}

export interface BrazierDef {
  id: string;
  label: string;
  x: number;
  z: number;
}

export interface GameSnapshot {
  mode: GameMode;
  timeOfDay: TimeOfDay;
  muted: boolean;
  elapsedSeconds: number;
  playerX: number;
  playerY: number;
  playerZ: number;
  playerHeading: number;
  cameraYaw: number;
  currentRegion: string;
  elevationMeters: number;
  discoveredLandmarks: string[];
  collectedRelics: string[];
  spunWheels: string[];
  litBraziers: string[];
  greetedGuides: string[];
  score: number;
  nearbyPrompt: {
    key: string;
    label: string;
    sublabel?: string;
  } | null;
  activeToast: {
    id: number;
    kicker: string;
    title: string;
    body: string;
  } | null;
  activeDialog: {
    name: string;
    role: string;
    topicTitle: string;
    text: string;
  } | null;
  completed: boolean;
}

export const LANDMARKS: LandmarkDef[] = [
  {
    id: 'durbar-pagoda',
    name: 'Nyatapola Pagoda',
    nepaliName: 'न्यातापोल मन्दिर',
    region: 'Durbar Square',
    x: 0,
    z: 18,
    radius: 17,
    elevationLabel: '1,350 m',
    shortLore: 'Five-tiered Newari temple rising on a stepped brick plinth.',
    heritageDetail:
      'Built in classic Newari pagoda style with hand-fired terracotta brick, intricately carved sal-wood struts, copper-gilt eaves, and twin stone guardian lions.',
    culturalFacts: [
      'Traditional pagodas use interlocking timber joints engineered to flex safely during Himalayan tremors.',
      'The gilded finial (gajur) crowns the roof as a sacred bridge between earth and sky.',
    ],
  },
  {
    id: 'great-stupa',
    name: 'Great Stupa of Wisdom',
    nepaliName: 'स्वयम्भू महाचैत्य',
    region: 'Stupa Hill',
    x: -44,
    z: -26,
    radius: 21,
    elevationLabel: '1,490 m',
    shortLore: 'Whitewashed dome beneath the watchful eyes of the Harmika.',
    heritageDetail:
      'Inspired by Swayambhunath and Boudhanath, its mandala plinth symbolizes earth, the dome represents water, the golden Harmika fire, and the thirteen rings the path toward awakening.',
    culturalFacts: [
      'Five-colored prayer flags carry blessings on the mountain wind: blue sky, white air, red fire, green water, yellow earth.',
      'Pilgrims walk clockwise (kora) while turning bronze mani prayer wheels.',
    ],
  },
  {
    id: 'royal-hiti',
    name: 'Royal Dhunge Dhara',
    nepaliName: 'हिटी ढुङ्गेधारा',
    region: 'Durbar Square',
    x: 11,
    z: 31,
    radius: 8,
    elevationLabel: '1,346 m',
    shortLore: 'Sunken carved stone waterspout fed by ancient aquifers.',
    heritageDetail:
      'Nepal’s historic stone spouts (hiti) are masterpieces of gravity-fed civic engineering, uniting carved mythical water guardians with cool Himalayan spring water.',
    culturalFacts: [
      'Many Kathmandu Valley hitis have flowed continuously for over a thousand years.',
      'Neighborhood festivals begin with ritual cleansing at the local stone courtyard spout.',
    ],
  },
  {
    id: 'lumbini-garden',
    name: 'Sacred Lotus Garden',
    nepaliName: 'लुम्बिनी शान्ति बगैंचा',
    region: 'Lotus Sanctuary',
    x: -36,
    z: 42,
    radius: 20,
    elevationLabel: '1,330 m',
    shortLore: 'Serene reflecting pond beside the weathered Ashoka Pillar.',
    heritageDetail:
      'Framed by blooming pink lotuses and crimson rhododendron (Lali Gurans) trees, this garden honors Lumbini—the tranquil birthplace of Siddhartha Gautama in southern Nepal.',
    culturalFacts: [
      'The Ashoka Pillar marks a stone inscription from 249 BCE commemorating the sacred grove.',
      'Lali Gurans (Rhododendron arboreum) is the national flower of Nepal, coloring spring hillsides crimson.',
    ],
  },
  {
    id: 'patan-hamlet',
    name: 'Terraced Village Hamlet',
    nepaliName: 'पहाडी गाउँ र खेत',
    region: 'Patan Terraces',
    x: 48,
    z: 10,
    radius: 17,
    elevationLabel: '1,385 m',
    shortLore: 'Carved hillside paddy terraces above the glacial river.',
    heritageDetail:
      'Generations of Nepali farmers sculpted steep slopes into curved emerald steps that conserve monsoon rainwater for rice, millet, and golden mustard blooms.',
    culturalFacts: [
      'Slate-roofed mud-brick homes feature overhanging wooden balconies for drying maize and chili garlands.',
      'During Tihar, families decorate courtyards with marigold garlands and glowing clay diyo oil lamps.',
    ],
  },
  {
    id: 'bhaktapur-shrine',
    name: 'Hilltop Pottery Shrine',
    nepaliName: 'भक्तपुर देवल',
    region: 'East Overlook',
    x: 46,
    z: -38,
    radius: 14,
    elevationLabel: '1,420 m',
    shortLore: 'Shikhara brick shrine gazing across the terraced river gorge.',
    heritageDetail:
      'Echoing Bhaktapur’s artisan courtyards, this terracotta spire overlooks the mountain river crossing and honors Nepal’s enduring pottery, brasswork, and woodcarving guilds.',
    culturalFacts: [
      'Newari woodcarvers shape peacock windows (Mayur Jhyal) without using a single metal nail.',
      'Handmade clay vessels cool water naturally during warm valley afternoons.',
    ],
  },
  {
    id: 'base-camp',
    name: 'Sagarmatha Lookout Camp',
    nepaliName: 'सगरमाथा आधार शिविर',
    region: 'High Pass',
    x: 8,
    z: -68,
    radius: 17,
    elevationLabel: '1,620 m',
    shortLore: 'Prayer-flag ridge facing the soaring Himalayan snow peaks.',
    heritageDetail:
      'A high mountain pass ringed by hand-stacked stone mani walls and expedition tents, opening unobstructed views of Machapuchare’s iconic spire and the Everest massif.',
    culturalFacts: [
      'Sagarmatha means "Goddess of the Sky" in Nepali; in Sherpa it is Chomolungma.',
      'Eight of the world’s fourteen peaks above 8,000 meters rise along Nepal’s northern horizon.',
    ],
  },
];

export const GUIDE_NPCS: GuideNpcDef[] = [
  {
    id: 'guide-surya',
    name: 'Surya Joshi',
    role: 'Master Woodcarver',
    region: 'Durbar Square',
    x: -7,
    z: 27,
    facing: 0.4,
    robeColor: 0x3b2d24,
    accentColor: 0xb4232d,
    hatType: 'dhaka',
    topicTitle: 'Living Heritage of Kathmandu',
    greeting: 'Namaste, traveler.',
    lore: 'Look closely at our five-tiered pagoda—every beam is pegged with sal wood so the temple bends like bamboo with the earth. Light the courtyard braziers with E to honor dusk, and follow the river bridge east to the terraced village.',
  },
  {
    id: 'guide-tashi',
    name: 'Ani Tashi',
    role: 'Stupa Keeper',
    region: 'Stupa Hill',
    x: -31,
    z: -15,
    facing: 0.85,
    robeColor: 0x7b1d24,
    accentColor: 0xd99b26,
    hatType: 'monk',
    topicTitle: 'Eyes of Wisdom & Prayer Wheels',
    greeting: 'Tashi Delek, friend.',
    lore: 'The four pairs of eyes atop the stupa watch every compass direction in compassion. The curved symbol between them is the Nepali numeral one—unity. Turn each prayer wheel clockwise as you walk the hill.',
  },
  {
    id: 'guide-maya',
    name: 'Maya Tamang',
    role: 'Lotus Gardener',
    region: 'Lotus Sanctuary',
    x: -24,
    z: 36,
    facing: -0.9,
    robeColor: 0x2c4e4a,
    accentColor: 0xd97326,
    hatType: 'shawl',
    topicTitle: 'Tihar Lights & Lali Gurans',
    greeting: 'Welcome to quiet waters.',
    lore: 'Each autumn during Tihar, clay butter lamps called diyo trace every doorway across Nepal. Press T anytime to watch dusk or starlit night awaken the courtyard lanterns around the valley.',
  },
  {
    id: 'guide-bimal',
    name: 'Bimal Gurung',
    role: 'Terrace Farmer',
    region: 'Patan Terraces',
    x: 41,
    z: 14,
    facing: -1.4,
    robeColor: 0x5c4932,
    accentColor: 0x285675,
    hatType: 'dhaka',
    topicTitle: 'Rice Steps & Dal Bhat',
    greeting: 'Dal Bhat power awaits!',
    lore: 'Our terraced hillsides catch every drop of monsoon mist from the peaks. Around here, travelers say "Dal Bhat power, 24 hour"—steaming lentils, mountain greens, and rice keep trekkers moving up to the high pass.',
  },
  {
    id: 'guide-pemba',
    name: 'Pemba Sherpa',
    role: 'Highland Guide',
    region: 'High Pass',
    x: 2,
    z: -60,
    facing: 0.25,
    robeColor: 0x2a4563,
    accentColor: 0xd44b2c,
    hatType: 'sherpa',
    topicTitle: 'Giants of the Horizon',
    greeting: 'Jam jam—keep climbing!',
    lore: 'From here you stand beneath the sacred ridge of Machapuchare and Sagarmatha. Stack a stone, pause for the wind in the flags, and watch the iridescent Danphe birds soaring above the snow line.',
  },
];

export const RELICS: RelicDef[] = [
  { id: 'relic-1', label: 'Courtyard Diyo', x: 0, z: 33, region: 'Durbar Square' },
  { id: 'relic-2', label: 'Hiti Spring Lamp', x: 11, z: 31, region: 'Durbar Square' },
  { id: 'relic-3', label: 'Pati Rest Lantern', x: -12, z: 22, region: 'Durbar Square' },
  { id: 'relic-4', label: 'Lion Gate Offering', x: 5, z: 9, region: 'Durbar Square' },
  { id: 'relic-5', label: 'Stupa Steps Khata', x: -29, z: -6, region: 'Stupa Hill' },
  { id: 'relic-6', label: 'West Kora Lamp', x: -57, z: -26, region: 'Stupa Hill' },
  { id: 'relic-7', label: 'North Kora Lamp', x: -44, z: -39, region: 'Stupa Hill' },
  { id: 'relic-8', label: 'Lotus Pier Diyo', x: -29, z: 48, region: 'Lotus Sanctuary' },
  { id: 'relic-9', label: 'Ashoka Offering', x: -46, z: 40, region: 'Lotus Sanctuary' },
  { id: 'relic-10', label: 'River Bridge Charm', x: 23, z: 8, yOffset: 1.5, region: 'Patan Terraces' },
  { id: 'relic-11', label: 'Terrace Ridge Lamp', x: 38, z: 22, region: 'Patan Terraces' },
  { id: 'relic-12', label: 'Village Courtyard Diyo', x: 54, z: 12, region: 'Patan Terraces' },
  { id: 'relic-13', label: 'Potter Shrine Lamp', x: 48, z: -35, region: 'East Overlook' },
  { id: 'relic-14', label: 'Mani Trail Offering', x: 12, z: -42, region: 'High Pass' },
  { id: 'relic-15', label: 'Summit Flag Diyo', x: 8, z: -74, region: 'High Pass' },
];

export const PRAYER_WHEEL_BANKS: PrayerWheelBankDef[] = [
  { id: 'wheels-stupa-south', label: 'South Stupa Prayer Wheels', x: -44, z: -13.5, angle: 0, count: 4 },
  { id: 'wheels-stupa-east', label: 'East Stupa Prayer Wheels', x: -31.5, z: -26, angle: Math.PI / 2, count: 4 },
  { id: 'wheels-stupa-west', label: 'West Stupa Prayer Wheels', x: -56.5, z: -26, angle: Math.PI / 2, count: 4 },
  { id: 'wheels-stupa-north', label: 'North Stupa Prayer Wheels', x: -44, z: -38.5, angle: 0, count: 4 },
  { id: 'wheels-durbar-west', label: 'Courtyard Mani Bank', x: -13, z: 15, angle: Math.PI / 2, count: 3 },
  { id: 'wheels-bridge-north', label: 'River Crossing Wheels', x: 16, z: -32, angle: 0.4, count: 3 },
  { id: 'wheels-pass-south', label: 'High Trail Mani Wheels', x: 1, z: -50, angle: 0.25, count: 3 },
  { id: 'wheels-camp-east', label: 'Base Camp Blessing Bank', x: 16, z: -67, angle: Math.PI / 2, count: 3 },
  { id: 'wheels-shrine', label: 'Overlook Shrine Wheels', x: 39, z: -38, angle: Math.PI / 2, count: 3 },
  { id: 'wheels-lumbini', label: 'Lotus Garden Wheels', x: -27, z: 33, angle: -0.5, count: 3 },
  { id: 'wheels-patan', label: 'Hamlet Blessing Wheels', x: 42, z: 3, angle: 0, count: 3 },
  { id: 'wheels-summit', label: 'Ridge Lookout Wheels', x: 6, z: -76, angle: 0, count: 3 },
];

export const BRAZIERS: BrazierDef[] = [
  { id: 'brazier-durbar-w', label: 'West Pagoda Brazier', x: -6.5, z: 25.5 },
  { id: 'brazier-durbar-e', label: 'East Pagoda Brazier', x: 6.5, z: 25.5 },
  { id: 'brazier-stupa', label: 'Stupa Lamp Altar', x: -35, z: -17 },
  { id: 'brazier-lumbini', label: 'Lotus Garden Lamp', x: -36, z: 31 },
  { id: 'brazier-camp', label: 'Sagarmatha Hearth', x: 8, z: -63 },
];

export const TIME_LABELS: Record<TimeOfDay, string> = {
  dawn: 'Dawn',
  noon: 'Day',
  sunset: 'Golden',
  night: 'Tihar Night',
};

export const TIME_ORDER: TimeOfDay[] = ['dawn', 'noon', 'sunset', 'night'];

export const TOTAL_TARGETS = {
  landmarks: LANDMARKS.length,
  relics: RELICS.length,
  wheels: PRAYER_WHEEL_BANKS.length,
  braziers: BRAZIERS.length,
  guides: GUIDE_NPCS.length,
};
