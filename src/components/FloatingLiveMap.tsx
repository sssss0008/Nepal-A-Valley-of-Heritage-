import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Maximize2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface FloatingLiveMapProps {
  regionName: string;
  onExpand: () => void;
  onClose: () => void;
}

const REGION_QUERY: Record<string, string> = {
  'Durbar Square': 'Kathmandu Durbar Square Nepal',
  'Asan Market': 'Asan Bazaar Kathmandu Nepal',
  'Stupa Hill': 'Swayambhunath Stupa Kathmandu Nepal',
  'Lotus Sanctuary': 'Maya Devi Temple Lumbini Nepal',
  'Pokhara Phewa': 'Phewa Lake Pokhara Nepal',
  'Patan Terraces': 'Patan Durbar Square Lalitpur Nepal',
  'Chitwan Jungle': 'Chitwan National Park Nepal',
  'East Overlook': 'Bhaktapur Durbar Square Nepal',
  'Upper Mustang': 'Lo Manthang Upper Mustang Nepal',
  'High Pass': 'Mount Everest Base Camp Nepal',
};

const MAPS_ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

function FloatingMapInner({
  regionName,
  onExpand,
  onClose,
}: FloatingLiveMapProps) {
  const placesLib = useMapsLibrary('places');
  const [center, setCenter] = useState<{ lat: number; lng: number; name: string } | null>(null);
  const fetchedQueryRef = useRef<string | null>(null);
  const inFlightRef = useRef(false);

  const query = REGION_QUERY[regionName] || 'Kathmandu Valley Nepal';

  useEffect(() => {
    if (!placesLib) return;
    if (fetchedQueryRef.current === query || inFlightRef.current) return;
    inFlightRef.current = true;

    let cancelled = false;
    placesLib.Place.searchByText({
      textQuery: query,
      fields: ['displayName', 'location'],
      maxResultCount: 1,
      language: 'en',
      region: 'NP',
    })
      .then(({ places }) => {
        if (cancelled) return;
        fetchedQueryRef.current = query;
        inFlightRef.current = false;
        const p = places?.[0];
        const loc = p?.location;
        if (!loc) return;
        const lat = typeof loc.lat === 'function' ? loc.lat() : (loc as unknown as { lat: number }).lat;
        const lng = typeof loc.lng === 'function' ? loc.lng() : (loc as unknown as { lng: number }).lng;
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          setCenter({ lat, lng, name: p.displayName || regionName });
        }
      })
      .catch(() => {
        fetchedQueryRef.current = query; // latch error — never retry loop
        inFlightRef.current = false;
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib, query, regionName]);

  return (
    <div className="w-[216px] bg-[#15120f]/92 border border-[#d99b26]/55 rounded overflow-hidden shadow-2xl pointer-events-auto">
      <div className="flex items-center justify-between px-2 py-1 border-b border-[#f4ede1]/12 text-[10px] font-mono">
        <span className="text-[#f2be49] truncate max-w-[140px]">{center?.name || regionName}</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onExpand}
            aria-label="Open full live map"
            className="p-0.5 text-[#f4ede1]/70 hover:text-[#f2be49] cursor-pointer"
          >
            <Maximize2 className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Hide floating live map"
            className="p-0.5 text-[#f4ede1]/70 hover:text-[#f4ede1] cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>

      <div className="w-[216px] h-[140px] relative bg-[#120e0b]">
        {center ? (
          <GoogleMap
            id="nepal-floating-minimap"
            mapId="DEMO_MAP_ID"
            style={{ width: '100%', height: '100%' }}
            defaultCenter={{ lat: center.lat, lng: center.lng }}
            center={{ lat: center.lat, lng: center.lng }}
            defaultZoom={12}
            mapTypeId="terrain"
            disableDefaultUI
            gestureHandling="cooperative"
            internalUsageAttributionIds={MAPS_ATTRIBUTION_IDS}
          >
            <AdvancedMarker position={{ lat: center.lat, lng: center.lng }} title={center.name}>
              <Pin background="#b4232d" borderColor="#f4ede1" glyphColor="#f4ede1" scale={0.8} />
            </AdvancedMarker>
          </GoogleMap>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[10px] font-mono text-[#f4ede1]/50">
            Locating live map…
          </div>
        )}
      </div>
    </div>
  );
}

export function FloatingLiveMap(props: FloatingLiveMapProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  if (!apiKey) return null;

  return (
    <APIProvider apiKey={apiKey} version="beta" libraries={['places', 'marker']} language="en" region="NP">
      <FloatingMapInner {...props} />
    </APIProvider>
  );
}
