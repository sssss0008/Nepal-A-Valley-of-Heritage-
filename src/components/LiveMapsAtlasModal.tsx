import {
  APIProvider,
  AdvancedMarker,
  AltitudeMode,
  GestureHandling,
  InfoWindow,
  Map as GoogleMap,
  Map3D,
  MapMode,
  Marker3D,
  Pin,
  Popover,
  useMap,
  useMapsLibrary,
  type Map3DRef,
} from '@vis.gl/react-google-maps';
import {
  Columns2,
  Compass,
  Footprints,
  Globe,
  Hotel,
  Landmark,
  Layers,
  Map as MapIcon,
  MapPin,
  Navigation,
  Orbit,
  Route as RouteIcon,
  Search,
  Star,
  Utensils,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { LANDMARKS, type GameSnapshot } from '../game/data';

interface LiveMapsAtlasModalProps {
  snapshot: GameSnapshot;
  initialLandmarkId?: string | null;
  onClose: () => void;
  onTravelInGame: (landmarkId: string) => void;
}

type AtlasViewMode = '3d' | '2d' | 'split';
type Map2DType = 'terrain' | 'hybrid' | 'satellite' | 'roadmap';

type NearbyCategory = 'restaurant' | 'lodging' | 'hindu_temple' | null;
type RouteTravelMode = 'DRIVING' | 'WALKING';

interface ResolvedPlace {
  id: string;
  landmarkId?: string;
  isNearby?: boolean;
  nearbyType?: NearbyCategory;
  displayName: string;
  formattedAddress: string;
  lat: number;
  lng: number;
  rating?: number | null;
  userRatingCount?: number | null;
}

interface RouteSummary {
  distanceText: string;
  durationText: string;
  mode: RouteTravelMode;
  fromName: string;
  toName: string;
}

// Search query hints for each in-game Nepal landmark (coordinates are always resolved live via Places API New)
const LANDMARK_QUERIES: Record<string, string> = {
  'durbar-pagoda': 'Nyatapola Temple Bhaktapur Nepal',
  'asan-bazaar': 'Asan Bazaar Kathmandu Nepal',
  'great-stupa': 'Swayambhunath Mahachaitya Kathmandu Nepal',
  'royal-hiti': 'Kathmandu Durbar Square Nepal',
  'lumbini-garden': 'Maya Devi Temple Lumbini Nepal',
  'phewa-dock': 'Phewa Lake Pokhara Nepal',
  'tal-barahi': 'Tal Barahi Temple Pokhara Nepal',
  'patan-hamlet': 'Patan Durbar Square Lalitpur Nepal',
  'chitwan-reserve': 'Chitwan National Park Nepal',
  'bhaktapur-shrine': 'Bhaktapur Durbar Square Nepal',
  'mustang-monastery': 'Lo Manthang Upper Mustang Nepal',
  'base-camp': 'Mount Everest Base Camp Nepal',
};

const MAPS_ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

function isQuotaError(err: unknown): boolean {
  const s = String(err ?? '');
  return (
    s.includes('RESOURCE_EXHAUSTED') ||
    s.includes('OVER_QUERY_LIMIT') ||
    s.includes('QuotaExceededError') ||
    s.includes('OverQuotaMapError') ||
    s.includes('429')
  );
}

function toResolvedPlace(
  place: google.maps.places.Place,
  landmarkId?: string,
): ResolvedPlace | null {
  const loc = place.location;
  if (!loc) return null;
  const lat = typeof loc.lat === 'function' ? loc.lat() : (loc as unknown as { lat: number }).lat;
  const lng = typeof loc.lng === 'function' ? loc.lng() : (loc as unknown as { lng: number }).lng;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return {
    id: place.id || `${lat.toFixed(5)},${lng.toFixed(5)}`,
    landmarkId,
    displayName: place.displayName || 'Heritage Site',
    formattedAddress: place.formattedAddress || 'Nepal',
    lat,
    lng,
    rating: place.rating ?? null,
    userRatingCount: place.userRatingCount ?? null,
  };
}

/** Smoothly pans & zooms the 2D Google Map and renders active live Route polylines */
function Map2DSyncController({
  selectedPlace,
  mapTypeId,
  routePolylines,
}: {
  selectedPlace: ResolvedPlace | null;
  mapTypeId: Map2DType;
  routePolylines: google.maps.Polyline[];
}) {
  const map = useMap('nepal-2d-map');
  const prevIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!map) return;
    map.setMapTypeId(mapTypeId);
  }, [map, mapTypeId]);

  useEffect(() => {
    if (!map || !selectedPlace) return;
    if (prevIdRef.current === selectedPlace.id) return;
    prevIdRef.current = selectedPlace.id;
    map.panTo({ lat: selectedPlace.lat, lng: selectedPlace.lng });
    map.setZoom(14);
  }, [map, selectedPlace]);

  useEffect(() => {
    if (!map) return;
    const attached: google.maps.Polyline[] = [];
    for (const pl of routePolylines) {
      pl.setMap(map);
      attached.push(pl);
    }
    if (attached.length > 0) {
      const bounds = new google.maps.LatLngBounds();
      for (const pl of attached) {
        pl.getPath().forEach((pt) => bounds.extend(pt));
      }
      if (!bounds.isEmpty()) map.fitBounds(bounds, 48);
    }
    return () => {
      for (const pl of attached) {
        pl.setMap(null);
      }
    };
  }, [map, routePolylines]);

  return null;
}

/** Inner workspace mounted inside <APIProvider> */
function AtlasInner({
  snapshot,
  initialLandmarkId,
  onClose,
  onTravelInGame,
}: LiveMapsAtlasModalProps) {
  const placesLib = useMapsLibrary('places');
  const routesLib = useMapsLibrary('routes');
  const map3dRef = useRef<Map3DRef | null>(null);

  const [viewMode, setViewMode] = useState<AtlasViewMode>('split');
  const [map3dMode, setMap3dMode] = useState<MapMode>(MapMode.HYBRID);
  const [map2dType, setMap2dType] = useState<Map2DType>('terrain');
  const [orbiting, setOrbiting] = useState(false);

  const [placesById, setPlacesById] = useState<Record<string, ResolvedPlace>>({});
  const [nearbyPlaces, setNearbyPlaces] = useState<ResolvedPlace[]>([]);
  const [activeNearby, setActiveNearby] = useState<NearbyCategory>(null);
  const [landmarkToPlaceId, setLandmarkToPlaceId] = useState<Record<string, string>>({});
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [activeLandmarkId, setActiveLandmarkId] = useState<string | null>(
    initialLandmarkId ?? null,
  );
  const [loadingText, setLoadingText] = useState<string | null>('Loading live heritage sites in Nepal…');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Live Route Planner (Route.computeRoutes)
  const [routeFromId, setRouteFromId] = useState<string>('durbar-pagoda');
  const [routeToId, setRouteToId] = useState<string>('great-stupa');
  const [routeMode, setRouteMode] = useState<RouteTravelMode>('DRIVING');
  const [routePolylines, setRoutePolylines] = useState<google.maps.Polyline[]>([]);
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const routeInFlightRef = useRef(false);

  // Interactive 3D popover & 2D InfoWindow anchors
  const [popoverOpenId, setPopoverOpenId] = useState<string | null>(null);
  const [popoverAnchor, setPopoverAnchor] =
    useState<google.maps.maps3d.Marker3DInteractiveElement | null>(null);
  const [infoWindowPlaceId, setInfoWindowPlaceId] = useState<string | null>(null);

  // Autocomplete search state (session-token bundled for cost efficiency)
  const [searchText, setSearchText] = useState('');
  const [suggestions, setSuggestions] = useState<google.maps.places.PlacePrediction[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);

  // StrictMode & quota-loop latches
  const initFetchedRef = useRef<string | null>(null);
  const initInFlightRef = useRef<boolean>(false);
  const lastSearchRef = useRef<string>('');
  const placesByIdRef = useRef<Record<string, ResolvedPlace>>({});
  const landmarkToPlaceIdRef = useRef<Record<string, string>>({});

  useEffect(() => {
    placesByIdRef.current = placesById;
  }, [placesById]);

  useEffect(() => {
    landmarkToPlaceIdRef.current = landmarkToPlaceId;
  }, [landmarkToPlaceId]);

  const fly3DToPlace = useCallback((place: ResolvedPlace) => {
    const ref = map3dRef.current;
    if (!ref) return;
    ref.stopCameraAnimation();
    setOrbiting(false);
    try {
      ref.flyCameraTo({
        endCamera: {
          center: { lat: place.lat, lng: place.lng, altitude: 140 },
          tilt: 66,
          heading: 18,
          range: 1450,
          roll: 0,
        },
        durationMillis: 1800,
      });
    } catch (err) {
      console.error('3D flyCameraTo failed:', err);
    }
  }, []);

  const handleToggleOrbit = () => {
    const ref = map3dRef.current;
    const target = selectedPlaceId ? placesById[selectedPlaceId] : null;
    if (!ref || !target) return;
    if (orbiting) {
      ref.stopCameraAnimation();
      setOrbiting(false);
      return;
    }
    try {
      setOrbiting(true);
      ref.flyCameraAround({
        camera: {
          center: { lat: target.lat, lng: target.lng, altitude: 140 },
          tilt: 66,
          range: 1500,
          heading: 0,
          roll: 0,
        },
        durationMillis: 16000,
        repeatCount: 2,
      });
    } catch (err) {
      setOrbiting(false);
      console.error('3D flyCameraAround failed:', err);
    }
  };

  // Single initial Places API (New) query to load real heritage sites in Nepal without hardcoding coordinates
  useEffect(() => {
    if (!placesLib) return;
    const initKey = initialLandmarkId ? `init:${initialLandmarkId}` : 'init:unesco';
    if (initFetchedRef.current === initKey || initInFlightRef.current) return;
    initInFlightRef.current = true;

    const query = initialLandmarkId
      ? LANDMARK_QUERIES[initialLandmarkId] || 'UNESCO heritage sites in Nepal'
      : 'UNESCO heritage sites in Nepal';

    let cancelled = false;
    setLoadingText('Locating live Nepal heritage sites…');
    setErrorMsg(null);

    placesLib.Place.searchByText({
      textQuery: query,
      fields: ['id', 'displayName', 'formattedAddress', 'location', 'rating', 'userRatingCount'],
      maxResultCount: initialLandmarkId ? 4 : 10,
      language: 'en',
      region: 'NP',
    })
      .then(({ places }) => {
        if (cancelled) return;
        initFetchedRef.current = initKey;
        initInFlightRef.current = false;

        const nextPlaces: Record<string, ResolvedPlace> = { ...placesByIdRef.current };
        const nextMap: Record<string, string> = { ...landmarkToPlaceIdRef.current };
        let firstId: string | null = null;

        for (const p of places ?? []) {
          const resolved = toResolvedPlace(p, !firstId && initialLandmarkId ? initialLandmarkId : undefined);
          if (!resolved) continue;
          nextPlaces[resolved.id] = resolved;
          if (!firstId) firstId = resolved.id;
        }
        if (firstId && initialLandmarkId) {
          nextMap[initialLandmarkId] = firstId;
        }

        setPlacesById(nextPlaces);
        setLandmarkToPlaceId(nextMap);
        if (firstId) {
          setSelectedPlaceId(firstId);
          setInfoWindowPlaceId(firstId);
          window.setTimeout(() => {
            if (nextPlaces[firstId!]) fly3DToPlace(nextPlaces[firstId!]);
          }, 500);
        } else {
          setErrorMsg('No matching heritage locations returned right now.');
        }
        setLoadingText(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        initFetchedRef.current = initKey; // latch error — never auto-retry
        initInFlightRef.current = false;
        setLoadingText(null);
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          setErrorMsg('Google Maps quota reached. Please try again later or update your Maps API account.');
        } else {
          setErrorMsg('Unable to load live Google Maps places. Check network or API settings.');
        }
        console.error('Initial Places searchByText failed:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib, initialLandmarkId, fly3DToPlace]);

  // On-demand single query when user selects one of our 12 in-game Nepal landmarks
  const selectGameLandmark = async (landmarkId: string) => {
    setActiveLandmarkId(landmarkId);
    setPopoverOpenId(null);

    const existingPlaceId = landmarkToPlaceIdRef.current[landmarkId];
    if (existingPlaceId && placesByIdRef.current[existingPlaceId]) {
      const existing = placesByIdRef.current[existingPlaceId];
      setSelectedPlaceId(existing.id);
      setInfoWindowPlaceId(existing.id);
      fly3DToPlace(existing);
      return;
    }

    if (!placesLib) return;
    const query = LANDMARK_QUERIES[landmarkId];
    if (!query) return;

    setLoadingText(`Flying to ${LANDMARKS.find((l) => l.id === landmarkId)?.name ?? 'site'}…`);
    setErrorMsg(null);
    try {
      const { places } = await placesLib.Place.searchByText({
        textQuery: query,
        fields: ['id', 'displayName', 'formattedAddress', 'location', 'rating', 'userRatingCount'],
        maxResultCount: 1,
        language: 'en',
        region: 'NP',
      });
      const first = places?.[0];
      const resolved = first ? toResolvedPlace(first, landmarkId) : null;
      if (resolved) {
        setPlacesById((prev) => ({ ...prev, [resolved.id]: resolved }));
        setLandmarkToPlaceId((prev) => ({ ...prev, [landmarkId]: resolved.id }));
        setSelectedPlaceId(resolved.id);
        setInfoWindowPlaceId(resolved.id);
        fly3DToPlace(resolved);
      } else {
        setErrorMsg('No Google Maps result found for that heritage site.');
      }
    } catch (err) {
      if (isQuotaError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        setErrorMsg('Google Maps quota reached.');
      } else {
        setErrorMsg('Could not resolve landmark on Google Maps.');
      }
      console.error('Landmark lookup failed:', err);
    } finally {
      setLoadingText(null);
    }
  };

  // Debounced Places API (New) Autocomplete with session token
  useEffect(() => {
    if (!placesLib) return;
    const q = searchText.trim();
    if (q.length < 3 || q === lastSearchRef.current) {
      if (q.length < 3) setSuggestions([]);
      return;
    }

    const timer = window.setTimeout(async () => {
      lastSearchRef.current = q;
      try {
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new placesLib.AutocompleteSessionToken();
        }
        const res = await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: q,
          includedRegionCodes: ['np'],
          sessionToken: sessionTokenRef.current,
          language: 'en',
        });
        const preds = (res.suggestions ?? [])
          .map((s) => s.placePrediction)
          .filter((p): p is google.maps.places.PlacePrediction => !!p)
          .slice(0, 5);
        setSuggestions(preds);
        setSearchOpen(preds.length > 0);
      } catch (err) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        console.error('Autocomplete failed:', err);
      }
    }, 340);

    return () => window.clearTimeout(timer);
  }, [placesLib, searchText]);

  const handleSelectSuggestion = async (pred: google.maps.places.PlacePrediction) => {
    setSearchOpen(false);
    setSuggestions([]);
    setSearchText(pred.text?.text ?? '');
    setLoadingText('Fetching place details…');
    try {
      const place = pred.toPlace();
      await place.fetchFields({
        fields: ['id', 'displayName', 'formattedAddress', 'location', 'rating', 'userRatingCount'],
      });
      sessionTokenRef.current = null; // rotate session token after completing selection
      const resolved = toResolvedPlace(place);
      if (resolved) {
        setPlacesById((prev) => ({ ...prev, [resolved.id]: resolved }));
        setSelectedPlaceId(resolved.id);
        setActiveLandmarkId(null);
        setInfoWindowPlaceId(resolved.id);
        fly3DToPlace(resolved);
      }
    } catch (err) {
      if (isQuotaError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      setErrorMsg('Unable to fetch place details.');
      console.error('fetchFields failed:', err);
    } finally {
      setLoadingText(null);
    }
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchText.trim();
    if (!q || !placesLib) return;
    setSearchOpen(false);
    setLoadingText(`Searching "${q}" in Nepal…`);
    setErrorMsg(null);
    try {
      const { places } = await placesLib.Place.searchByText({
        textQuery: `${q} Nepal`,
        fields: ['id', 'displayName', 'formattedAddress', 'location', 'rating', 'userRatingCount'],
        maxResultCount: 1,
        language: 'en',
        region: 'NP',
      });
      const first = places?.[0];
      const resolved = first ? toResolvedPlace(first) : null;
      if (resolved) {
        setPlacesById((prev) => ({ ...prev, [resolved.id]: resolved }));
        setSelectedPlaceId(resolved.id);
        setActiveLandmarkId(null);
        setInfoWindowPlaceId(resolved.id);
        fly3DToPlace(resolved);
      } else {
        setErrorMsg(`No matches for "${q}" in Nepal.`);
      }
    } catch (err) {
      if (isQuotaError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      setErrorMsg('Search failed. Please try again.');
      console.error('Manual searchByText failed:', err);
    } finally {
      setLoadingText(null);
    }
  };

  const resolveLandmarkPlace = async (landmarkId: string): Promise<ResolvedPlace | null> => {
    const existingId = landmarkToPlaceIdRef.current[landmarkId];
    if (existingId && placesByIdRef.current[existingId]) {
      return placesByIdRef.current[existingId];
    }
    if (!placesLib) return null;
    const query = LANDMARK_QUERIES[landmarkId];
    if (!query) return null;
    const { places } = await placesLib.Place.searchByText({
      textQuery: query,
      fields: ['id', 'displayName', 'formattedAddress', 'location', 'rating', 'userRatingCount'],
      maxResultCount: 1,
      language: 'en',
      region: 'NP',
    });
    const first = places?.[0];
    const resolved = first ? toResolvedPlace(first, landmarkId) : null;
    if (resolved) {
      setPlacesById((prev) => ({ ...prev, [resolved.id]: resolved }));
      setLandmarkToPlaceId((prev) => ({ ...prev, [landmarkId]: resolved.id }));
    }
    return resolved;
  };

  const handleComputeRoute = async () => {
    if (!routesLib || !placesLib || routeInFlightRef.current) return;
    if (routeFromId === routeToId) {
      setErrorMsg('Choose two different heritage sites to compute a route.');
      return;
    }
    routeInFlightRef.current = true;
    setLoadingText(`Calculating live ${routeMode.toLowerCase()} route…`);
    setErrorMsg(null);
    try {
      const [originPlace, destPlace] = await Promise.all([
        resolveLandmarkPlace(routeFromId),
        resolveLandmarkPlace(routeToId),
      ]);
      if (!originPlace || !destPlace) {
        setErrorMsg('Could not resolve origin or destination site.');
        return;
      }

      const result = await routesLib.Route.computeRoutes({
        origin: { lat: originPlace.lat, lng: originPlace.lng },
        destination: { lat: destPlace.lat, lng: destPlace.lng },
        travelMode: routeMode as unknown as google.maps.TravelMode,
        fields: ['path', 'distanceMeters', 'durationMillis'],
      });
      const route = result.routes?.[0];
      if (!route) {
        setErrorMsg('No direct route available for that mode.');
        return;
      }

      const created = route.createPolylines({
        polylineOptions: {
          strokeColor: routeMode === 'WALKING' ? '#22c55e' : '#f2be49',
          strokeWeight: 4,
          strokeOpacity: 0.92,
        },
      });
      setRoutePolylines(created);

      const km = route.distanceMeters ? (route.distanceMeters / 1000).toFixed(1) : '?';
      const mins = route.durationMillis ? Math.round(route.durationMillis / 60000) : 0;
      const durText = mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins} min`;

      setRouteSummary({
        distanceText: `${km} km`,
        durationText: durText,
        mode: routeMode,
        fromName: LANDMARKS.find((l) => l.id === routeFromId)?.name ?? routeFromId,
        toName: LANDMARKS.find((l) => l.id === routeToId)?.name ?? routeToId,
      });
      setSelectedPlaceId(originPlace.id);
      if (viewMode === '3d') setViewMode('split');
    } catch (err) {
      if (isQuotaError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        setErrorMsg('Google Maps quota reached for routes.');
      } else {
        setErrorMsg('Unable to compute route right now (try another pair of sites).');
      }
      console.error('Route.computeRoutes failed:', err);
    } finally {
      routeInFlightRef.current = false;
      setLoadingText(null);
    }
  };

  const handleClearRoute = () => {
    setRoutePolylines([]);
    setRouteSummary(null);
  };

  const handleSearchNearby = async (cat: Exclude<NearbyCategory, null>) => {
    if (!placesLib || !selectedPlaceId) return;
    const anchor = placesByIdRef.current[selectedPlaceId];
    if (!anchor) return;
    if (activeNearby === cat) {
      setActiveNearby(null);
      setNearbyPlaces([]);
      return;
    }

    setActiveNearby(cat);
    const label = cat === 'restaurant' ? 'restaurants' : cat === 'lodging' ? 'hotels' : 'temples';
    setLoadingText(`Searching nearby ${label} around ${anchor.displayName}…`);
    setErrorMsg(null);
    try {
      const { places } = await placesLib.Place.searchNearby({
        fields: ['id', 'displayName', 'formattedAddress', 'location', 'rating', 'userRatingCount'],
        locationRestriction: {
          center: { lat: anchor.lat, lng: anchor.lng },
          radius: 2000,
        },
        includedPrimaryTypes: [cat],
        maxResultCount: 8,
        language: 'en',
      });
      const resolved: ResolvedPlace[] = [];
      for (const p of places ?? []) {
        const rp = toResolvedPlace(p);
        if (rp) {
          resolved.push({ ...rp, isNearby: true, nearbyType: cat });
        }
      }
      setNearbyPlaces(resolved);
      if (resolved.length === 0) {
        setErrorMsg(`No nearby ${label} found within 2 km.`);
      }
    } catch (err) {
      if (isQuotaError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      setErrorMsg(`Nearby ${label} search failed.`);
      console.error('Place.searchNearby failed:', err);
    } finally {
      setLoadingText(null);
    }
  };

  const placeList = [...Object.values(placesById), ...nearbyPlaces];
  const lookupPlace = (id: string | null) => {
    if (!id) return null;
    return placesById[id] ?? nearbyPlaces.find((p) => p.id === id) ?? null;
  };
  const selectedPlace = lookupPlace(selectedPlaceId);
  const infoWindowPlace = lookupPlace(infoWindowPlaceId);
  const popoverPlace = lookupPlace(popoverOpenId);

  const map3DVisible = viewMode === '3d' || viewMode === 'split';
  const map2DVisible = viewMode === '2d' || viewMode === 'split';

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[#120e0b] pointer-events-auto">
      {/* Top Bar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#1a1511] border-b border-[#d99b26]/40">
        <div className="flex items-center gap-2.5">
          <Globe className="w-5 h-5 text-[#f2be49]" />
          <div>
            <h2
              className="text-base md:text-lg font-semibold text-[#f4ede1] leading-none"
              style={{ fontFamily: 'Cinzel, Georgia, serif' }}
            >
              Live Google Maps &amp; 3D Scene
            </h2>
            <p className="text-[10px] font-mono text-[#f4ede1]/60 mt-0.5">
              Photorealistic 3D Tiles · Satellite &amp; Terrain · Live Places API
            </p>
          </div>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center gap-1 bg-[#120e0b] p-1 rounded border border-[#f4ede1]/12">
          {([
            ['3d', '3D Scene', Orbit],
            ['split', 'Split 3D + 2D', Columns2],
            ['2d', '2D Map', MapIcon],
          ] as [AtlasViewMode, string, typeof Orbit][]).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setViewMode(id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-sm cursor-pointer transition-colors whitespace-nowrap ${
                viewMode === id
                  ? 'bg-[#b4232d] text-[#f4ede1]'
                  : 'text-[#f4ede1]/70 hover:text-[#f4ede1] hover:bg-[#f4ede1]/10'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Search Input with Autocomplete Dropdown */}
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <form onSubmit={handleSearchSubmit} className="flex items-center">
            <Search className="w-3.5 h-3.5 text-[#f2be49] absolute left-2.5 pointer-events-none" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onFocus={() => suggestions.length > 0 && setSearchOpen(true)}
              placeholder="Search any place in Nepal…"
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#0f0c09] border border-[#f4ede1]/20 rounded-sm text-[#f4ede1] placeholder:text-[#f4ede1]/45 focus:outline-none focus:border-[#f2be49]"
            />
          </form>
          {searchOpen && suggestions.length > 0 && (
            <ul className="absolute left-0 right-0 top-full mt-1 z-50 bg-[#1a1511] border border-[#d99b26]/45 rounded shadow-2xl overflow-hidden">
              {suggestions.map((pred) => (
                <li key={pred.placeId}>
                  <button
                    type="button"
                    onClick={() => handleSelectSuggestion(pred)}
                    className="w-full text-left px-3 py-2 text-xs text-[#f4ede1]/90 hover:bg-[#b4232d]/80 border-b border-[#f4ede1]/8 last:border-b-0 cursor-pointer"
                  >
                    {pred.text?.text}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close live Google Maps"
          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-[#f4ede1]/10 hover:bg-[#f4ede1]/20 text-[#f4ede1] rounded-sm cursor-pointer"
        >
          <X className="w-4 h-4" />
          Back to Game
        </button>
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
        {/* Left Sidebar: 12 In-Game Heritage Landmarks synced to Real-World Google Maps */}
        <aside className="shrink-0 w-full lg:w-72 max-h-44 lg:max-h-none overflow-y-auto journal-scroll bg-[#16120e] border-b lg:border-b-0 lg:border-r border-[#d99b26]/25 p-3 space-y-2">
          <div className="flex items-center justify-between px-1 pb-1 border-b border-[#f4ede1]/10">
            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#f2be49]">
              Nepal Heritage Sites
            </span>
            <span className="text-[10px] font-mono text-[#f4ede1]/55">
              {snapshot.discoveredLandmarks.length}/{LANDMARKS.length} visited
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-1 gap-1.5">
            {LANDMARKS.map((lm) => {
              const found = snapshot.discoveredLandmarks.includes(lm.id);
              const isSelected = activeLandmarkId === lm.id;
              return (
                <button
                  key={lm.id}
                  type="button"
                  onClick={() => selectGameLandmark(lm.id)}
                  className={`text-left px-2.5 py-2 rounded-sm border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#b4232d]/85 border-[#f2be49]/75 text-[#f4ede1]'
                      : 'bg-[#1d1712] hover:bg-[#282019] border-[#f4ede1]/10 text-[#f4ede1]/85'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold truncate">{lm.name}</span>
                    {found && <span className="text-[9px] font-mono text-[#f2be49]">★</span>}
                  </div>
                  <div className="text-[10px] text-[#f4ede1]/60 truncate">
                    {lm.region} · {lm.elevationLabel}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Live Route Planner (Driving & Trekking) */}
          <div className="pt-3 mt-2 border-t border-[#f4ede1]/12 space-y-2">
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.14em] text-[#f2be49]">
              <RouteIcon className="w-3.5 h-3.5" />
              Live Route Planner
            </div>
            <select
              value={routeFromId}
              onChange={(e) => setRouteFromId(e.target.value)}
              className="w-full px-2 py-1 text-[11px] bg-[#120e0b] border border-[#f4ede1]/18 rounded-sm text-[#f4ede1]"
              aria-label="Route origin"
            >
              {LANDMARKS.map((l) => (
                <option key={l.id} value={l.id}>
                  From: {l.name}
                </option>
              ))}
            </select>
            <select
              value={routeToId}
              onChange={(e) => setRouteToId(e.target.value)}
              className="w-full px-2 py-1 text-[11px] bg-[#120e0b] border border-[#f4ede1]/18 rounded-sm text-[#f4ede1]"
              aria-label="Route destination"
            >
              {LANDMARKS.map((l) => (
                <option key={l.id} value={l.id}>
                  To: {l.name}
                </option>
              ))}
            </select>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setRouteMode('DRIVING')}
                className={`flex-1 px-2 py-1 text-[10px] font-medium rounded-sm cursor-pointer ${
                  routeMode === 'DRIVING' ? 'bg-[#d99b26] text-[#15120f]' : 'bg-[#261f18] text-[#f4ede1]/75'
                }`}
              >
                Driving
              </button>
              <button
                type="button"
                onClick={() => setRouteMode('WALKING')}
                className={`flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 text-[10px] font-medium rounded-sm cursor-pointer ${
                  routeMode === 'WALKING' ? 'bg-[#22c55e] text-[#15120f]' : 'bg-[#261f18] text-[#f4ede1]/75'
                }`}
              >
                <Footprints className="w-3 h-3" />
                Trekking
              </button>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={handleComputeRoute}
                className="flex-1 py-1.5 text-[11px] font-semibold bg-[#b4232d] hover:bg-[#c92a35] text-[#f4ede1] rounded-sm cursor-pointer"
              >
                Show Route
              </button>
              {routeSummary && (
                <button
                  type="button"
                  onClick={handleClearRoute}
                  className="px-2.5 py-1.5 text-[10px] bg-[#261f18] hover:bg-[#332920] text-[#f4ede1]/80 rounded-sm cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            {routeSummary && (
              <div className="p-2 rounded bg-[#231c16] border border-[#f2be49]/35 text-[10px] font-mono text-[#f4ede1]/90">
                <div className="text-[#f2be49] font-semibold">
                  {routeSummary.distanceText} · {routeSummary.durationText} ({routeSummary.mode.toLowerCase()})
                </div>
                <div className="text-[#f4ede1]/65 truncate mt-0.5">
                  {routeSummary.fromName} → {routeSummary.toName}
                </div>
              </div>
            )}
          </div>

          {/* Nearby Real Places Search */}
          <div className="pt-3 border-t border-[#f4ede1]/12 space-y-2">
            <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#f2be49]">
              Nearby Around Site
            </div>
            <div className="grid grid-cols-3 gap-1">
              {([
                ['restaurant', 'Food', Utensils],
                ['lodging', 'Hotels', Hotel],
                ['hindu_temple', 'Temples', Landmark],
              ] as const).map(([cat, label, Icon]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleSearchNearby(cat)}
                  className={`flex flex-col items-center gap-0.5 py-1.5 text-[10px] rounded-sm border cursor-pointer ${
                    activeNearby === cat
                      ? 'bg-[#285675] border-[#93c5fd] text-[#f4ede1]'
                      : 'bg-[#1d1712] border-[#f4ede1]/12 text-[#f4ede1]/75 hover:text-[#f4ede1]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Right Map Viewport(s) */}
        <div className="flex-1 min-h-0 flex flex-col relative">
          {/* Status / Error Bar */}
          {(loadingText || errorMsg) && (
            <div className="shrink-0 px-4 py-1.5 bg-[#1d1610] border-b border-[#d99b26]/30 flex items-center justify-between text-[11px] font-mono">
              <span className={errorMsg ? 'text-[#fca5a5]' : 'text-[#f2be49]'}>
                {errorMsg ?? loadingText}
              </span>
              {errorMsg && (
                <button
                  type="button"
                  onClick={() => setErrorMsg(null)}
                  className="text-[#f4ede1]/70 hover:text-[#f4ede1] underline cursor-pointer"
                >
                  Dismiss
                </button>
              )}
            </div>
          )}

          {/* Dual / Single Map Panes (Explicit Height for CF2) */}
          <div className="flex-1 min-h-0 flex flex-col md:flex-row">
            {/* Live Photorealistic 3D Google Maps Scene */}
            {map3DVisible && (
              <div
                className={`relative min-h-[260px] flex-1 ${
                  map2DVisible ? 'border-b md:border-b-0 md:border-r border-[#d99b26]/35' : ''
                }`}
              >
                {selectedPlace ? (
                  <>
                    <Map3D
                      ref={map3dRef}
                      id="nepal-3d-map"
                      className="w-full h-full block"
                      style={{ width: '100%', height: '100%', display: 'block' }}
                      mode={map3dMode}
                      gestureHandling={GestureHandling.GREEDY}
                      internalUsageAttributionIds={MAPS_ATTRIBUTION_IDS}
                      defaultCenter={{ lat: selectedPlace.lat, lng: selectedPlace.lng, altitude: 140 }}
                      defaultRange={1750}
                      defaultHeading={18}
                      defaultTilt={66}
                      defaultRoll={0}
                    >
                      {placeList.map((p) => (
                        <Marker3D
                          key={p.id}
                          position={{ lat: p.lat, lng: p.lng, altitude: 85 }}
                          altitudeMode={AltitudeMode.RELATIVE_TO_GROUND}
                          extruded
                          title={p.displayName}
                          ref={
                            popoverOpenId === p.id
                              ? (el) => {
                                  if (
                                    typeof google !== 'undefined' &&
                                    google.maps?.maps3d?.Marker3DInteractiveElement &&
                                    el instanceof google.maps.maps3d.Marker3DInteractiveElement
                                  ) {
                                    setPopoverAnchor(el);
                                  }
                                }
                              : undefined
                          }
                          onClick={() => {
                            setSelectedPlaceId(p.id);
                            setInfoWindowPlaceId(p.id);
                            setPopoverOpenId(p.id);
                            if (p.landmarkId) setActiveLandmarkId(p.landmarkId);
                          }}
                        >
                          <Pin
                            background={
                              p.id === selectedPlace.id
                                ? '#b4232d'
                                : p.isNearby
                                  ? '#2563eb'
                                  : '#d99b26'
                            }
                            borderColor="#f4ede1"
                            glyphColor="#f4ede1"
                          />
                        </Marker3D>
                      ))}

                      {popoverPlace && popoverAnchor && (
                        <Popover
                          open
                          anchor={popoverAnchor}
                          onClose={() => setPopoverOpenId(null)}
                        >
                          <div className="p-2 max-w-[220px] text-[#15120f]">
                            <div className="font-semibold text-xs">{popoverPlace.displayName}</div>
                            <div className="text-[11px] opacity-80 mt-0.5">
                              {popoverPlace.formattedAddress}
                            </div>
                          </div>
                        </Popover>
                      )}
                    </Map3D>

                    {/* 3D Controls Overlay (no backdrop-filter) */}
                    <div className="absolute top-3 left-3 flex items-center gap-1.5 z-10">
                      <span className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider bg-[#15120f]/86 text-[#f2be49] border border-[#d99b26]/45 rounded-sm">
                        3D Photorealistic
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setMap3dMode((m) =>
                            m === MapMode.HYBRID ? MapMode.SATELLITE : MapMode.HYBRID,
                          )
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium bg-[#15120f]/86 hover:bg-[#282019] text-[#f4ede1] border border-[#f4ede1]/25 rounded-sm cursor-pointer"
                      >
                        <Layers className="w-3 h-3 text-[#f2be49]" />
                        {map3dMode === MapMode.HYBRID ? 'Labels On' : 'Satellite'}
                      </button>
                      <button
                        type="button"
                        onClick={handleToggleOrbit}
                        className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium border rounded-sm cursor-pointer ${
                          orbiting
                            ? 'bg-[#b4232d] border-[#f2be49] text-[#f4ede1]'
                            : 'bg-[#15120f]/86 hover:bg-[#282019] border-[#f4ede1]/25 text-[#f4ede1]'
                        }`}
                      >
                        <Orbit className="w-3 h-3" />
                        {orbiting ? 'Stop Orbit' : '360° Fly-Around'}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-[#15120f] text-[#f4ede1]/70 gap-2 p-6 text-center">
                    <Compass className="w-8 h-8 text-[#f2be49]" />
                    <div className="text-sm font-medium">
                      {errorMsg ? 'Map View Unavailable' : 'Connecting to Google Photorealistic 3D Tiles…'}
                    </div>
                    <div className="text-[11px] font-mono text-[#f4ede1]/50">
                      Resolving live coordinates from Google Places API
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Live 2D Google Map with Terrain / Satellite / Street View */}
            {map2DVisible && (
              <div className="relative min-h-[260px] flex-1">
                {selectedPlace ? (
                  <>
                    <GoogleMap
                      id="nepal-2d-map"
                      mapId="DEMO_MAP_ID"
                      style={{ width: '100%', height: '100%' }}
                      defaultCenter={{ lat: selectedPlace.lat, lng: selectedPlace.lng }}
                      defaultZoom={13}
                      mapTypeId={map2dType}
                      gestureHandling="greedy"
                      streetViewControl
                      fullscreenControl={false}
                      mapTypeControl={false}
                      internalUsageAttributionIds={MAPS_ATTRIBUTION_IDS}
                    >
                      <Map2DSyncController
                        selectedPlace={selectedPlace}
                        mapTypeId={map2dType}
                        routePolylines={routePolylines}
                      />

                      {placeList.map((p) => (
                        <AdvancedMarker
                          key={p.id}
                          position={{ lat: p.lat, lng: p.lng }}
                          title={p.displayName}
                          onClick={() => {
                            setSelectedPlaceId(p.id);
                            setInfoWindowPlaceId(p.id);
                            if (p.landmarkId) setActiveLandmarkId(p.landmarkId);
                            fly3DToPlace(p);
                          }}
                        >
                          <Pin
                            background={
                              p.id === selectedPlace.id
                                ? '#b4232d'
                                : p.isNearby
                                  ? '#2563eb'
                                  : '#d99b26'
                            }
                            borderColor="#15120f"
                            glyphColor="#f4ede1"
                          />
                        </AdvancedMarker>
                      ))}

                      {infoWindowPlace && (
                        <InfoWindow
                          position={{ lat: infoWindowPlace.lat, lng: infoWindowPlace.lng }}
                          onCloseClick={() => setInfoWindowPlaceId(null)}
                        >
                          <div className="text-[#15120f] max-w-[210px] p-0.5">
                            <div className="font-semibold text-xs leading-snug">
                              {infoWindowPlace.displayName}
                            </div>
                            <div className="text-[11px] text-[#4a3c32] mt-0.5">
                              {infoWindowPlace.formattedAddress}
                            </div>
                            {infoWindowPlace.rating != null && (
                              <div className="text-[11px] font-mono mt-1 text-[#92400e]">
                                ★ {infoWindowPlace.rating.toFixed(1)}
                                {infoWindowPlace.userRatingCount
                                  ? ` (${infoWindowPlace.userRatingCount.toLocaleString()})`
                                  : ''}
                              </div>
                            )}
                          </div>
                        </InfoWindow>
                      )}
                    </GoogleMap>

                    {/* 2D Map Type Switcher */}
                    <div className="absolute top-3 left-3 flex items-center gap-1 z-10">
                      <span className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider bg-[#15120f]/86 text-[#f2be49] border border-[#d99b26]/45 rounded-sm mr-1">
                        2D Live Map
                      </span>
                      {(['terrain', 'hybrid', 'satellite', 'roadmap'] as Map2DType[]).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setMap2dType(t)}
                          className={`px-2 py-1 text-[10px] font-medium capitalize rounded-sm border cursor-pointer ${
                            map2dType === t
                              ? 'bg-[#b4232d] border-[#f2be49] text-[#f4ede1]'
                              : 'bg-[#15120f]/86 hover:bg-[#282019] border-[#f4ede1]/25 text-[#f4ede1]'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-[#191410] text-[#f4ede1]/65 text-xs font-mono">
                    {errorMsg ? 'Map unavailable' : 'Loading live terrain map…'}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Bottom Selected Place Telemetry & Teleport Strip */}
          {selectedPlace && (
            <div className="shrink-0 px-4 py-2.5 bg-[#1a1511] border-t border-[#d99b26]/35 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#f2be49] shrink-0" />
                  <span className="text-sm font-semibold text-[#f4ede1] truncate">
                    {selectedPlace.displayName}
                  </span>
                  {selectedPlace.rating != null && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#f2be49]">
                      <Star className="w-3 h-3 fill-[#f2be49]" />
                      {selectedPlace.rating.toFixed(1)}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-[#f4ede1]/65 font-mono truncate">
                  {selectedPlace.formattedAddress} · {selectedPlace.lat.toFixed(4)}°N,{' '}
                  {selectedPlace.lng.toFixed(4)}°E
                </div>
              </div>

              <div className="flex items-center gap-2">
                {activeLandmarkId && (
                  <button
                    type="button"
                    onClick={() => onTravelInGame(activeLandmarkId)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#b4232d] hover:bg-[#c92a35] text-[#f4ede1] text-xs font-semibold rounded-sm border border-[#f2be49]/50 cursor-pointer whitespace-nowrap"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    Visit in 3D Game
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function LiveMapsAtlasModal(props: LiveMapsAtlasModalProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  if (!apiKey) {
    return (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0d0a08]/85 pointer-events-auto"
        role="dialog"
        aria-modal="true"
        aria-label="Google Maps unavailable"
      >
        <div className="w-full max-w-md p-6 bg-[#1a1511] border border-[#d99b26]/45 rounded-md text-center space-y-3">
          <Globe className="w-8 h-8 text-[#f2be49] mx-auto" />
          <h2 className="text-lg font-semibold text-[#f4ede1]" style={{ fontFamily: 'Cinzel, serif' }}>
            Google Maps Key Required
          </h2>
          <p className="text-xs text-[#f4ede1]/75 leading-relaxed">
            Configure <code className="font-mono text-[#f2be49]">VITE_GOOGLE_MAPS_API_KEY</code> in your environment to enable the live 2D and Photorealistic 3D Nepal atlas.
          </p>
          <button
            type="button"
            onClick={props.onClose}
            className="px-4 py-2 bg-[#b4232d] text-[#f4ede1] text-xs font-semibold rounded-sm cursor-pointer"
          >
            Back to Game
          </button>
        </div>
      </div>
    );
  }

  return (
    <APIProvider
      apiKey={apiKey}
      version="beta"
      libraries={['maps3d', 'marker', 'places', 'routes']}
      language="en"
      region="NP"
    >
      <AtlasInner {...props} />
    </APIProvider>
  );
}
