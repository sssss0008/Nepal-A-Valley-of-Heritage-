export type TimeOfDay = 'dawn' | 'noon' | 'sunset' | 'night';
export type WeatherType = 'clear' | 'mist' | 'rain' | 'snow';
export type CameraViewMode = 'third' | 'first';
export type GameMode = 'title' | 'playing' | 'paused' | 'victory';
export type ActiveMiniGame = 'none' | 'baghchal' | 'madal';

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
  autoCycle: boolean;
  weather: WeatherType;
  cameraView: CameraViewMode;
  pointerLocked: boolean;
  photoMode: boolean;
  photoFov: number;
  inBoat: boolean;
  isGliding: boolean;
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
  wonBaghChal: boolean;
  madalBestScore: number;
  postcardsTaken: number;
  score: number;
  rankTitle: string;
  nearbyPrompt: {
    key: string;
    label: string;
    sublabel?: string;
    kind?: 'interact' | 'boat' | 'baghchal' | 'madal';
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
    id: 'asan-bazaar',
    name: 'Asan Heritage Bazaar',
    nepaliName: 'असन बजार',
    region: 'Asan Market',
    x: -2,
    z: 58,
    radius: 16,
    elevationLabel: '1,348 m',
    shortLore: 'Colorful spice, pottery, brassware, and marigold market alley.',
    heritageDetail:
      'One of Kathmandu’s oldest crossroads markets, buzzing beneath crimson and saffron canopies with pyramid mounds of turmeric, chili, pashmina shawls, and singing bowls.',
    culturalFacts: [
      'Merchants have traded along Asan’s cobblestone intersection since the historic trans-Himalayan caravan era.',
      'Early mornings see fresh marigold garlands strung for daily household puja offerings.',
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
    id: 'phewa-dock',
    name: 'Phewa Lakeside Dock',
    nepaliName: 'फेवा ताल घाट',
    region: 'Pokhara Phewa',
    x: -55,
    z: 0,
    radius: 13,
    elevationLabel: '822 m',
    shortLore: 'Painted wooden dunga boats moored on Pokhara’s mirror lake.',
    heritageDetail:
      'Gateway to Phewa Lake beneath the Annapurna massif. Board a hand-painted wooden rowboat to glide past floating Tihar oil lamps toward the central island temple.',
    culturalFacts: [
      'Pokhara is Nepal’s adventure capital, famous for serene boating and high-altitude paragliding.',
      'Hold Space while jumping from hills to unfurl your own valley glider scarf!',
    ],
  },
  {
    id: 'tal-barahi',
    name: 'Tal Barahi Island Temple',
    nepaliName: 'ताल बाराही मन्दिर',
    region: 'Pokhara Phewa',
    x: -74,
    z: 0,
    radius: 11,
    elevationLabel: '824 m',
    shortLore: 'Two-tiered brick pagoda crowned by water in the heart of Phewa Lake.',
    heritageDetail:
      'Accessible by rowboat across Phewa’s rippling waters, this sacred island sanctuary blends golden pagoda eaves with the calm reflection of Machapuchare above.',
    culturalFacts: [
      'Pilgrims cross the lake each morning with marigolds and brass offering plates.',
      'Evening light turns the island sanctuary and surrounding water a deep saffron glow.',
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
    id: 'chitwan-reserve',
    name: 'Chitwan Rhino Sanctuary',
    nepaliName: 'चितवन निकुञ्ज',
    region: 'Chitwan Jungle',
    x: 78,
    z: 48,
    radius: 22,
    elevationLabel: '415 m',
    shortLore: 'Subtropical sal grove, tall elephant grass, and one-horned rhinos.',
    heritageDetail:
      'Honoring Chitwan National Park in Nepal’s lush Terai lowlands, home to the majestic armored Greater One-Horned Rhinoceros, swaying elephant grass, and timber machan watchtowers.',
    culturalFacts: [
      'Conservation efforts in Chitwan helped revive the one-horned rhinoceros population across Nepal.',
      'Tharu communities build elevated wooden watchtowers to view wildlife safely at dawn and dusk.',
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
    id: 'mustang-monastery',
    name: 'Mustang Cliff Monastery',
    nepaliName: 'मुस्ताङ गुम्बा',
    region: 'Upper Mustang',
    x: -58,
    z: -80,
    radius: 19,
    elevationLabel: '3,840 m',
    shortLore: 'Red-striped gompa nestled beneath ancient sky-cave sandstone cliffs.',
    heritageDetail:
      'Inspired by Lo Manthang and the mystique of Upper Mustang, sculpted ochre cliffs shelter millennia-old sky caves beside a vibrant ochre, crimson, and whitewashed monastery.',
    culturalFacts: [
      'Over 10,000 hand-carved caves dot the towering sandstone cliffs of Upper Mustang.',
      'Whitewashed walls striped with crimson mineral pigment signify sacred monastic protection.',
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
    elevationLabel: '5,364 m',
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
    lore: 'Our five-tiered pagoda flexes like bamboo during tremors. Try the Madal drum ceremony on the eastern steps, or challenge yourself at Bagh-Chal on the West Pati veranda!',
  },
  {
    id: 'guide-dipak',
    name: 'Dipak Shrestha',
    role: 'Asan Spice Merchant',
    region: 'Asan Market',
    x: 4,
    z: 55,
    facing: -0.6,
    robeColor: 0x6b3a1e,
    accentColor: 0xe8a828,
    hatType: 'dhaka',
    topicTitle: 'Caravans of Asan Bazaar',
    greeting: 'Fresh turmeric and singing bowls!',
    lore: 'Every color under these canopies tells a story—crimson tika, saffron marigold, warm brass gagri pitchers, and hand-loomed Dhaka cloth. Press P anytime to frame a postcard shot of the bazaar!',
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
    lore: 'The four pairs of eyes atop the stupa watch every compass direction in compassion. Turn each prayer wheel clockwise, and try holding Space in midair as you leap down toward Phewa Lake!',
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
    lore: 'During Tihar, floating sky lanterns rise above the valley while clay butter lamps glow on Phewa Lake and this lotus pond. Switch on Tihar Night or Auto Cycle in the dock below!',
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
    lore: 'Follow the trail south-east past the terraced fields to reach Chitwan’s sal forest and watch the great one-horned rhinos roaming among the tall elephant grass.',
  },
  {
    id: 'guide-rina',
    name: 'Rina Tharu',
    role: 'Jungle Naturalist',
    region: 'Chitwan Jungle',
    x: 68,
    z: 46,
    facing: -0.5,
    robeColor: 0x355c3c,
    accentColor: 0xd94826,
    hatType: 'shawl',
    topicTitle: 'Guardians of the Terai',
    greeting: 'Subha prabhat, explorer!',
    lore: 'Our wooden machan tower gives a clear view of the rhinos grazing in the elephant grass. Wait quietly at dusk and you’ll see golden fireflies awaken around the sal trunks.',
  },
  {
    id: 'guide-tenzin',
    name: 'Tenzin Lama',
    role: 'Mustang Historian',
    region: 'Upper Mustang',
    x: -50,
    z: -72,
    facing: 0.7,
    robeColor: 0x701c1c,
    accentColor: 0xd99b26,
    hatType: 'monk',
    topicTitle: 'Sky Caves of the Lost Kingdom',
    greeting: 'Kuzu zangpo, traveler.',
    lore: 'Look up into the red sandstone wall behind our monastery—those carved sky caves sheltered monks and scrolls high above the wind-scoured canyon for centuries.',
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
    lore: 'Try toggling Snow weather from the bottom dock while gazing at Machapuchare and Sagarmatha. When you jump from this ridge, hold Space to open your paraglider wing!',
  },
];

export const RELICS: RelicDef[] = [
  { id: 'relic-1', label: 'Courtyard Diyo', x: 0, z: 33, region: 'Durbar Square' },
  { id: 'relic-2', label: 'Hiti Spring Lamp', x: 11, z: 31, region: 'Durbar Square' },
  { id: 'relic-3', label: 'Pati Rest Lantern', x: -12, z: 22, region: 'Durbar Square' },
  { id: 'relic-4', label: 'Lion Gate Offering', x: 5, z: 9, region: 'Durbar Square' },
  { id: 'relic-5', label: 'Asan Spice Lamp', x: -6, z: 60, region: 'Asan Market' },
  { id: 'relic-6', label: 'Bazaar Brass Offering', x: 5, z: 64, region: 'Asan Market' },
  { id: 'relic-7', label: 'Stupa Steps Khata', x: -29, z: -6, region: 'Stupa Hill' },
  { id: 'relic-8', label: 'West Kora Lamp', x: -57, z: -26, region: 'Stupa Hill' },
  { id: 'relic-9', label: 'North Kora Lamp', x: -44, z: -39, region: 'Stupa Hill' },
  { id: 'relic-10', label: 'Lotus Pier Diyo', x: -29, z: 48, region: 'Lotus Sanctuary' },
  { id: 'relic-11', label: 'Ashoka Offering', x: -46, z: 40, region: 'Lotus Sanctuary' },
  { id: 'relic-12', label: 'Phewa Dock Lantern', x: -56, z: 4, region: 'Pokhara Phewa' },
  { id: 'relic-13', label: 'Tal Barahi Blessing', x: -74, z: 5, region: 'Pokhara Phewa' },
  { id: 'relic-14', label: 'Lakeside Shore Diyo', x: -86, z: -12, region: 'Pokhara Phewa' },
  { id: 'relic-15', label: 'River Bridge Charm', x: 23, z: 8, yOffset: 1.5, region: 'Patan Terraces' },
  { id: 'relic-16', label: 'Terrace Ridge Lamp', x: 38, z: 22, region: 'Patan Terraces' },
  { id: 'relic-17', label: 'Village Courtyard Diyo', x: 54, z: 12, region: 'Patan Terraces' },
  { id: 'relic-18', label: 'Chitwan Machan Lamp', x: 74, z: 41, region: 'Chitwan Jungle' },
  { id: 'relic-19', label: 'Rhino Meadow Khata', x: 84, z: 55, region: 'Chitwan Jungle' },
  { id: 'relic-20', label: 'Sal Grove Offering', x: 69, z: 60, region: 'Chitwan Jungle' },
  { id: 'relic-21', label: 'Potter Shrine Lamp', x: 48, z: -35, region: 'East Overlook' },
  { id: 'relic-22', label: 'Mustang Gate Diyo', x: -52, z: -69, region: 'Upper Mustang' },
  { id: 'relic-23', label: 'Sky Cave Relic', x: -66, z: -79, region: 'Upper Mustang' },
  { id: 'relic-24', label: 'Mani Trail Offering', x: 12, z: -42, region: 'High Pass' },
  { id: 'relic-25', label: 'Summit Flag Diyo', x: 8, z: -74, region: 'High Pass' },
];

export const PRAYER_WHEEL_BANKS: PrayerWheelBankDef[] = [
  { id: 'wheels-stupa-south', label: 'South Stupa Prayer Wheels', x: -44, z: -13.5, angle: 0, count: 4 },
  { id: 'wheels-stupa-east', label: 'East Stupa Prayer Wheels', x: -31.5, z: -26, angle: Math.PI / 2, count: 4 },
  { id: 'wheels-stupa-west', label: 'West Stupa Prayer Wheels', x: -56.5, z: -26, angle: Math.PI / 2, count: 4 },
  { id: 'wheels-stupa-north', label: 'North Stupa Prayer Wheels', x: -44, z: -38.5, angle: 0, count: 4 },
  { id: 'wheels-durbar-west', label: 'Courtyard Mani Bank', x: -13, z: 15, angle: Math.PI / 2, count: 3 },
  { id: 'wheels-asan', label: 'Asan Arch Wheels', x: -10, z: 54, angle: 0.4, count: 3 },
  { id: 'wheels-phewa', label: 'Phewa Shore Wheels', x: -53, z: -9, angle: Math.PI / 2, count: 3 },
  { id: 'wheels-mustang-w', label: 'Mustang Gompa Bank', x: -63, z: -74, angle: 0.2, count: 4 },
  { id: 'wheels-mustang-e', label: 'Canyon Chorten Wheels', x: -49, z: -79, angle: Math.PI / 2, count: 3 },
  { id: 'wheels-bridge-north', label: 'River Crossing Wheels', x: 16, z: -32, angle: 0.4, count: 3 },
  { id: 'wheels-pass-south', label: 'High Trail Mani Wheels', x: 1, z: -50, angle: 0.25, count: 3 },
  { id: 'wheels-camp-east', label: 'Base Camp Blessing Bank', x: 16, z: -67, angle: Math.PI / 2, count: 3 },
  { id: 'wheels-shrine', label: 'Overlook Shrine Wheels', x: 39, z: -38, angle: Math.PI / 2, count: 3 },
  { id: 'wheels-lumbini', label: 'Lotus Garden Wheels', x: -27, z: 33, angle: -0.5, count: 3 },
  { id: 'wheels-patan', label: 'Hamlet Blessing Wheels', x: 42, z: 3, angle: 0, count: 3 },
];

export const BRAZIERS: BrazierDef[] = [
  { id: 'brazier-durbar-w', label: 'West Pagoda Brazier', x: -6.5, z: 25.5 },
  { id: 'brazier-durbar-e', label: 'East Pagoda Brazier', x: 6.5, z: 25.5 },
  { id: 'brazier-asan', label: 'Asan Square Lamp', x: 0, z: 62 },
  { id: 'brazier-stupa', label: 'Stupa Lamp Altar', x: -35, z: -17 },
  { id: 'brazier-lumbini', label: 'Lotus Garden Lamp', x: -36, z: 31 },
  { id: 'brazier-phewa', label: 'Phewa Dock Beacon', x: -55, z: -4.5 },
  { id: 'brazier-chitwan', label: 'Chitwan Campfire', x: 73, z: 48 },
  { id: 'brazier-mustang', label: 'Mustang Monastery Hearth', x: -56, z: -72 },
];

// World coordinates for interactive cultural activity stations
export const BAGH_CHAL_POS = { x: -9.2, z: 24 };
export const MADAL_DRUM_POS = { x: 6.5, z: 28.5 };
export const BOAT_DOCK_POS = { x: -55.5, z: 0 };

export const TIME_LABELS: Record<TimeOfDay, string> = {
  dawn: 'Dawn',
  noon: 'Day',
  sunset: 'Golden',
  night: 'Tihar',
};

export const TIME_ORDER: TimeOfDay[] = ['dawn', 'noon', 'sunset', 'night'];

export const WEATHER_LABELS: Record<WeatherType, string> = {
  clear: 'Clear',
  mist: 'Mist',
  rain: 'Rain',
  snow: 'Snow',
};

export const WEATHER_ORDER: WeatherType[] = ['clear', 'mist', 'rain', 'snow'];

export const TOTAL_TARGETS = {
  landmarks: LANDMARKS.length,
  relics: RELICS.length,
  wheels: PRAYER_WHEEL_BANKS.length,
  braziers: BRAZIERS.length,
  guides: GUIDE_NPCS.length,
};

export function getHeritageRank(score: number): string {
  if (score >= 6200) return 'Master of Heritage';
  if (score >= 4200) return 'Mountain Pilgrim';
  if (score >= 2500) return 'Temple Keeper';
  if (score >= 1100) return 'Trail Explorer';
  return 'Valley Visitor';
}
