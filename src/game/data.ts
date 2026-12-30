export type TimeOfDay = 'dawn' | 'noon' | 'sunset' | 'night';
export type WeatherType = 'clear' | 'mist' | 'rain' | 'snow';
export type CameraViewMode = 'third' | 'first';
export type GameMode = 'title' | 'playing' | 'paused' | 'victory';
export type ActiveMiniGame = 'none' | 'baghchal' | 'madal' | 'kite' | 'pottery';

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
  nepaliSpeech: string;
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

export interface QuestDef {
  id: string;
  chapter: number;
  title: string;
  nepaliTitle: string;
  summary: string;
  targetX: number;
  targetZ: number;
  rewardLabel: string;
  rewardOutfitId?: string;
  rewardGliderId?: string;
}

export interface OutfitDef {
  id: string;
  name: string;
  subtitle: string;
  vestColor: number;
  dauraColor: number;
  sashColor: number;
  pantColor: number;
  packColor: number;
  skinColor: number;
  unlockHint: string;
}

export interface GliderDef {
  id: string;
  name: string;
  panels: [number, number, number, number, number];
  unlockHint: string;
}

export interface WildlifeSpeciesDef {
  id: 'rhino' | 'danphe' | 'eagle' | 'yak';
  name: string;
  nepaliName: string;
  region: string;
  description: string;
  fact: string;
}

export interface AudioMixerState {
  wind: boolean;
  windVol: number;
  bells: boolean;
  bellsVol: number;
  river: boolean;
  riverVol: number;
  flute: boolean;
  fluteVol: number;
  rain: boolean;
  rainVol: number;
  nepaliVoice: boolean;
}

export interface KeyBindings {
  interact: string;
  jump: string;
  viewToggle: string;
  photoMode: string;
  journal: string;
  liveMap: string;
}

export interface GameSettings {
  cameraSmoothing: number; // 0.3 .. 1.0
  lookSensitivity: number; // 0.4 .. 2.0
  floatingGoogleMap: boolean;
  showRadarMinimap: boolean;
}

export interface RadarEntity {
  id: string;
  kind: 'landmark' | 'guide' | 'relic' | 'wildlife' | 'wheel' | 'brazier' | 'activity';
  x: number;
  z: number;
  label?: string;
  done?: boolean;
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
  completedQuests: string[];
  activeQuestId: string | null;
  unlockedOutfits: string[];
  activeOutfitId: string;
  unlockedGliders: string[];
  activeGliderId: string;
  spottedWildlife: string[];
  wonBaghChal: boolean;
  madalBestScore: number;
  wonKite: boolean;
  potteryBestScore: number;
  postcardsTaken: number;
  score: number;
  rankTitle: string;
  audioMixer: AudioMixerState;
  radarEntities: RadarEntity[];
  nearbyPrompt: {
    key: string;
    label: string;
    sublabel?: string;
    kind?: 'interact' | 'boat' | 'baghchal' | 'madal' | 'kite' | 'pottery';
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
    nepaliSpeech?: string;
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
    nepaliSpeech: 'नमस्ते यात्री! नेपालको सम्पदा उपत्यकामा स्वागत छ।',
    lore: 'Our five-tiered pagoda flexes like bamboo during tremors. Try the Madal drum ceremony on the eastern steps, fly a Dashain kite nearby, or play Bagh-Chal on the West Pati!',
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
    nepaliSpeech: 'नमस्ते! असन बजारमा ताजा मसला र सिङ्गिङ बाउल छ।',
    lore: 'Every color under these canopies tells a story—crimson tika, saffron marigold, warm brass gagri pitchers, and hand-loomed Dhaka cloth. Press G anytime to explore real Kathmandu in live 3D Google Maps!',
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
    nepaliSpeech: 'टाशी देलेक साथी! माने घुमाएर शान्ति पाउनुहोस्।',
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
    nepaliSpeech: 'शान्त पानीको बगैंचामा स्वागत छ।',
    lore: 'During Tihar, floating sky lanterns rise above the valley while clay butter lamps glow on Phewa Lake and this lotus pond. Open Audio Settings to mix mountain wind, river water, temple bells, and Bansuri flute!',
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
    nepaliSpeech: 'दाल भात पावर २४ आवर! स्वागत छ।',
    lore: 'Follow the trail south-east past the terraced fields to reach Chitwan’s sal forest and photograph the great one-horned rhinos roaming among the tall elephant grass.',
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
    nepaliSpeech: 'शुभ प्रभात! चितवन निकुञ्जमा गैंडा हेर्न आउनुहोस्।',
    lore: 'Our wooden machan tower gives a clear view of the rhinos grazing in the elephant grass. Spot them or capture them in Photo Mode to complete your Wildlife Photo Journal!',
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
    nepaliSpeech: 'कुजु जाङ्पो! मुस्ताङको गुम्बामा स्वागत छ।',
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
    nepaliSpeech: 'जाम जाम साथी! सगरमाथाको काखमा स्वागत छ।',
    lore: 'Notice the drifting clouds and waterfall gorge below the ridge. Leap from this pass and hold Space to soar across the valley with your unlockable paraglider colors!',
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

export const QUESTS: QuestDef[] = [
  {
    id: 'quest-durbar',
    chapter: 1,
    title: 'Awaken Durbar Square',
    nepaliTitle: 'दरबार स्क्वायरको यात्रा',
    summary: 'Speak with Surya Joshi and light at least 1 courtyard brazier in Durbar Square.',
    targetX: -7,
    targetZ: 27,
    rewardLabel: 'Newari Crimson Coat + Crimson Wing',
    rewardOutfitId: 'newari-crimson',
    rewardGliderId: 'crimson-dawn',
  },
  {
    id: 'quest-stupa',
    chapter: 2,
    title: 'Turn the Wheels of Wisdom',
    nepaliTitle: 'स्वयम्भू माने यात्रा',
    summary: 'Reach the Great Stupa of Wisdom and spin 3 prayer wheel banks.',
    targetX: -44,
    targetZ: -26,
    rewardLabel: 'Mustang Saffron Robe',
    rewardOutfitId: 'mustang-saffron',
  },
  {
    id: 'quest-phewa',
    chapter: 3,
    title: 'Sail to Tal Barahi',
    nepaliTitle: 'फेवा तालको नौका यात्रा',
    summary: 'Row across Pokhara’s Phewa Lake to discover Tal Barahi Island Temple.',
    targetX: -74,
    targetZ: 0,
    rewardLabel: 'Annapurna Sky Glider',
    rewardGliderId: 'annapurna-sky',
  },
  {
    id: 'quest-chitwan',
    chapter: 4,
    title: 'Track the One-Horned Rhino',
    nepaliTitle: 'चितवन गैंडा अवलोकन',
    summary: 'Visit Chitwan Rhino Sanctuary and spot a Greater One-Horned Rhino.',
    targetX: 78,
    targetZ: 48,
    rewardLabel: 'Tharu Forest Outfit + Emerald Wing',
    rewardOutfitId: 'tharu-forest',
    rewardGliderId: 'terai-emerald',
  },
  {
    id: 'quest-artisan',
    chapter: 5,
    title: 'Master of Nepali Crafts',
    nepaliTitle: 'नेपाली कला र संस्कृति',
    summary: 'Win Bagh-Chal, Changa Chet Kite, Madal Rhythm, OR score 60%+ on the Pottery Wheel.',
    targetX: 42,
    targetZ: -34,
    rewardLabel: 'Royal Gold Glider',
    rewardGliderId: 'royal-gold',
  },
  {
    id: 'quest-summit',
    chapter: 6,
    title: 'Reach Sagarmatha Ridge',
    nepaliTitle: 'सगरमाथाको काखमा',
    summary: 'Visit Upper Mustang Monastery and ascend to Sagarmatha Lookout Camp.',
    targetX: 8,
    targetZ: -68,
    rewardLabel: 'Sherpa Alpine Expedition Gear',
    rewardOutfitId: 'sherpa-alpine',
  },
];

export const OUTFITS: OutfitDef[] = [
  {
    id: 'kathmandu-dhaka',
    name: 'Kathmandu Dhaka',
    subtitle: 'Classic Daura-Suruwal & Waistcoat',
    vestColor: 0x262932,
    dauraColor: 0xf1e7d5,
    sashColor: 0xb4232d,
    pantColor: 0x3a322a,
    packColor: 0x9b4d2a,
    skinColor: 0xc28c68,
    unlockHint: 'Starter Outfit',
  },
  {
    id: 'newari-crimson',
    name: 'Newari Crimson',
    subtitle: 'Festival Velvet & Gold Sash',
    vestColor: 0x7c1d26,
    dauraColor: 0xf5ebd8,
    sashColor: 0xd99b26,
    pantColor: 0x2b201c,
    packColor: 0x6b2f1f,
    skinColor: 0xc28c68,
    unlockHint: 'Complete Ch. 1: Awaken Durbar Square',
  },
  {
    id: 'mustang-saffron',
    name: 'Mustang Saffron',
    subtitle: 'Lo Manthang Highland Robe',
    vestColor: 0x8f3a1c,
    dauraColor: 0xdf9f32,
    sashColor: 0x6b161b,
    pantColor: 0x45281c,
    packColor: 0x5c3723,
    skinColor: 0xb8815c,
    unlockHint: 'Complete Ch. 2: Turn the Wheels',
  },
  {
    id: 'tharu-forest',
    name: 'Tharu Forest',
    subtitle: 'Chitwan Naturalist Attire',
    vestColor: 0x2a4f38,
    dauraColor: 0xe6dec5,
    sashColor: 0xc96228,
    pantColor: 0x3b3828,
    packColor: 0x4d4129,
    skinColor: 0xb9825d,
    unlockHint: 'Complete Ch. 4: Track the Rhino',
  },
  {
    id: 'sherpa-alpine',
    name: 'Sherpa Alpine',
    subtitle: 'High-Altitude Summit Jacket',
    vestColor: 0x1e3f66,
    dauraColor: 0xd95332,
    sashColor: 0xf2be49,
    pantColor: 0x20262e,
    packColor: 0x2e4a66,
    skinColor: 0xc08a66,
    unlockHint: 'Complete Ch. 6: Reach Sagarmatha Ridge',
  },
];

export const GLIDER_COLORS: GliderDef[] = [
  {
    id: 'prayer-flags',
    name: 'Prayer Flags',
    panels: [0x2662a8, 0xf2eee4, 0xbf2c2a, 0x2c824c, 0xe6b228],
    unlockHint: 'Starter Glider',
  },
  {
    id: 'crimson-dawn',
    name: 'Crimson Dawn',
    panels: [0x7c1d26, 0xb4232d, 0xf2be49, 0xb4232d, 0x7c1d26],
    unlockHint: 'Complete Ch. 1',
  },
  {
    id: 'annapurna-sky',
    name: 'Annapurna Sky',
    panels: [0x1c4a70, 0x3f82ad, 0xeef5fa, 0x3f82ad, 0x1c4a70],
    unlockHint: 'Complete Ch. 3',
  },
  {
    id: 'terai-emerald',
    name: 'Terai Emerald',
    panels: [0x1e4d30, 0x3d824b, 0xd9a738, 0x3d824b, 0x1e4d30],
    unlockHint: 'Complete Ch. 4',
  },
  {
    id: 'royal-gold',
    name: 'Royal Gold',
    panels: [0x8a5b14, 0xc99220, 0xfcf2cc, 0xc99220, 0x8a5b14],
    unlockHint: 'Complete Ch. 5',
  },
];

export const WILDLIFE_SPECIES: WildlifeSpeciesDef[] = [
  {
    id: 'rhino',
    name: 'Greater One-Horned Rhino',
    nepaliName: 'एकसिङ्गे गैंडा',
    region: 'Chitwan Jungle',
    description: 'Armored Terai giant grazing peacefully inside tall swaying elephant grass.',
    fact: 'Recognized by thick armor-like skin folds and a single dark horn made of keratin.',
  },
  {
    id: 'yak',
    name: 'Himalayan Yak',
    nepaliName: 'चौंरी गाई',
    region: 'Patan & High Pass',
    description: 'Shaggy high-altitude companion adorned with traditional crimson horn tassels.',
    fact: 'Yaks thrive above 3,000 meters and have carried goods across Himalayan passes for millennia.',
  },
  {
    id: 'danphe',
    name: 'Himalayan Monal (Danphe)',
    nepaliName: 'डाँफे',
    region: 'Valley Skies',
    description: 'Nepal’s iridescent national bird gliding above sacred pagodas and stupas.',
    fact: 'Males shimmer with nine distinct metallic colors resembling the Himalayan dawn.',
  },
  {
    id: 'eagle',
    name: 'Himalayan Golden Eagle',
    nepaliName: 'हिमाली चील',
    region: 'Mustang & High Pass',
    description: 'Broad-winged highland raptor circling thermal winds above the peaks.',
    fact: 'Golden eagles ride mountain updrafts across altitudes exceeding 4,000 meters.',
  },
];

// World coordinates for interactive cultural activity stations
export const BAGH_CHAL_POS = { x: -9.2, z: 24 };
export const MADAL_DRUM_POS = { x: 6.5, z: 28.5 };
export const KITE_POS = { x: 16, z: 36 };
export const POTTERY_POS = { x: 42, z: -34 };
export const BOAT_DOCK_POS = { x: -55.5, z: 0 };

export const DEFAULT_AUDIO_MIXER: AudioMixerState = {
  wind: true,
  windVol: 0.72,
  bells: true,
  bellsVol: 0.85,
  river: true,
  riverVol: 0.75,
  flute: true,
  fluteVol: 0.55,
  rain: true,
  rainVol: 0.8,
  nepaliVoice: true,
};

export const DEFAULT_KEY_BINDINGS: KeyBindings = {
  interact: 'KeyE',
  jump: 'Space',
  viewToggle: 'KeyC',
  photoMode: 'KeyP',
  journal: 'KeyJ',
  liveMap: 'KeyG',
};

export const DEFAULT_SETTINGS: GameSettings = {
  cameraSmoothing: 0.72,
  lookSensitivity: 1.0,
  floatingGoogleMap: false,
  showRadarMinimap: true,
};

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
  quests: QUESTS.length,
  wildlife: WILDLIFE_SPECIES.length,
};

export function getHeritageRank(score: number): string {
  if (score >= 7600) return 'Living Legend of Nepal';
  if (score >= 5800) return 'Master of Heritage';
  if (score >= 4000) return 'Mountain Pilgrim';
  if (score >= 2200) return 'Temple Keeper';
  if (score >= 1000) return 'Trail Explorer';
  return 'Valley Visitor';
}
