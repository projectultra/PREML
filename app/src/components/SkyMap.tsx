import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Loader2, Search, Compass, AlertCircle } from 'lucide-react';
import { initializeIframeCommunication } from '../utils/hscmapComms';

interface Galaxy {
  id: string;
  ra: number;
  dec: number;
  distance: number;
  magnitude?: number;
}

interface GalaxyDetails {
  object_id: string;
  ra: number | null;
  dec: number | null;
  g_mag: number | null;
  r_mag: number | null;
  i_mag: number | null;
  z_mag: number | null;
  y_mag: number | null;
  redshift: number | null;
  morphology: string | null;
}

interface SkyMapProps {
  width: number;
  height: number;
  onGalaxySelect: (details: GalaxyDetails | null, isLoading: boolean) => void;
}

const SkyMap: React.FC<SkyMapProps> = ({ height, onGalaxySelect }) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [windowId, setWindowId] = useState<string | null>(null);
  const [iframeUrl, setIframeUrl] = useState<string>('');
  const [mapInitError, setMapInitError] = useState<string | null>(null);
  const [selection, setSelection] = useState<string>('');
  const [nearbyGalaxies, setNearbyGalaxies] = useState<Galaxy[]>([]);
  const [selectedGalaxyId, setSelectedGalaxyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [raDecInput, setRaDecInput] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  const apiBaseUrl = '';

  const parseRaDec = (input: string): { ra: number; dec: number } | null => {
    try {
      const raMatch = input.match(/α=(-?\d+\.\d+)°/);
      const decMatch = input.match(/δ=(-?\d+\.\d+)°/);
      if (!raMatch || !decMatch) {
        return null;
      }
      const ra = parseFloat(raMatch[1]);
      const dec = parseFloat(decMatch[1]);
      if (isNaN(ra) || isNaN(dec)) {
        return null;
      }
      return { ra, dec };
    } catch {
      return null;
    }
  };

  const queryHscDatabase = async (ra: number, dec: number) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await axios.post(`${apiBaseUrl}/api/queryGalaxies`, {
        ra,
        dec,
        radius: 10 / 3600,
      });
      const galaxies = response.data.galaxies || [];
      galaxies.sort((a: Galaxy, b: Galaxy) => a.id.localeCompare(b.id));
      setNearbyGalaxies(galaxies);
      setSelectedGalaxyId(null);
      onGalaxySelect(null, false);
    } catch (err: any) {
      setNearbyGalaxies([]);
      setSelectedGalaxyId(null);
      onGalaxySelect(null, false);
      setError(err.response?.data?.error || 'Failed to query galaxies from the catalog.');
    } finally {
      setIsLoading(false);
    }
  };

  const queryGalaxyDetails = async (objectId: string, ra: number, dec: number) => {
    onGalaxySelect(null, true);
    setError(null);
    try {
      const response = await axios.post(`${apiBaseUrl}/api/queryGalaxyDetails`, { object_id: objectId });
      const details = response.data.details;
      onGalaxySelect({ ...details, ra, dec }, false);
    } catch (err: any) {
      onGalaxySelect(null, false);
      setError(err.response?.data?.error || 'Failed to load galaxy details.');
    }
  };

  const handleGalaxySelect = (galaxy: Galaxy) => {
    setSelectedGalaxyId(galaxy.id);
    queryGalaxyDetails(galaxy.id, galaxy.ra, galaxy.dec);
  };

  const handleSearchGalaxies = (e?: React.FormEvent) => {
    e?.preventDefault();
    const raDec = parseRaDec(raDecInput);
    if (raDec) {
      queryHscDatabase(raDec.ra, raDec.dec);
    } else {
      setError('Enter coordinates in the format α=75.194502° δ=-33.193044°');
    }
  };

  useEffect(() => {
    axios
      .post(`${apiBaseUrl}/api/window/new`, { title: 'My HSC Map' })
      .then((response) => {
        const { id, url } = response.data;
        setWindowId(id);
        setIframeUrl(new URL(url, apiBaseUrl || window.location.origin).toString());
        setMapInitError(null);
      })
      .catch(() => {
        setMapInitError('Sky map service is offline. Use the redshift estimator on the right to enter magnitudes directly.');
      });
  }, [apiBaseUrl]);

  useEffect(() => {
    if (!iframeRef.current || !windowId) return;

    const cleanup = initializeIframeCommunication(
      iframeRef.current,
      windowId,
      (message) => {
        if (message.type === 'callback') {
          axios
            .post(`${apiBaseUrl}/api/window/${windowId}/callback/${message.args.cbid}`, {
              args: message.args.args,
            })
            .catch((err) => console.error('Callback error:', err));
        } else if (message.type === 'catalog_click') {
          const { catalog_id, index, ra, dec } = message.args;
          setSelection(`RA ${ra.toFixed(4)}°, Dec ${dec.toFixed(4)}°`);
          axios
            .post(`${apiBaseUrl}/api/window/${windowId}/selection`, {
              type: 'point',
              catalog_id,
              index,
              ra,
              dec,
            })
            .catch((err) => console.error('Failed to send point selection:', err));
        } else if (message.type === 'region_selection') {
          const { area } = message.args;
          const [c0, c1] = area;
          setSelection(
            `RA ${(c0.a * 180 / Math.PI).toFixed(4)}°–${(c1.a * 180 / Math.PI).toFixed(4)}°, ` +
            `Dec ${(c0.d * 180 / Math.PI).toFixed(4)}°–${(c1.d * 180 / Math.PI).toFixed(4)}°`
          );
          axios
            .post(`${apiBaseUrl}/api/window/${windowId}/selection`, {
              type: 'region',
              area,
            })
            .catch((err) => console.error('Failed to send region selection:', err));
        }
      }
    );

    axios
      .post(`${apiBaseUrl}/api/window/${windowId}/catalog/new`, {
        ra: [150.0, 151.0],
        dec: [1.0, 2.0],
        name: 'Sample Catalog',
        columns: { mag: [20.5, 21.0] },
        color: [0, 1, 0, 0.5],
      })
      .catch((err) => console.error('Failed to add catalog:', err));

    axios
      .post(`${apiBaseUrl}/api/window/${windowId}/jump_to`, {
        ra: 150.5,
        dec: 1.5,
        fov: 1.0,
      })
      .catch((err) => console.error('Failed to jump to position:', err));

    return cleanup;
  }, [windowId, apiBaseUrl]);

  return (
    <div className="space-y-4">
      <form onSubmit={handleSearchGalaxies} className="flex flex-col sm:flex-row gap-2">
        <label htmlFor="raDecInput" className="sr-only">
          Right Ascension and Declination coordinates
        </label>
        <input
          id="raDecInput"
          type="text"
          value={raDecInput}
          onChange={(e) => {
            setRaDecInput(e.target.value);
            if (error) setError(null);
          }}
          placeholder="α=75.194502° δ=-33.193044°"
          className="field-input font-mono text-xs sm:text-sm flex-1"
          disabled={isLoading}
        />
        <button type="submit" disabled={isLoading} className="btn-solid shrink-0">
          {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          {isLoading ? 'Searching…' : 'Search'}
        </button>
      </form>

      {error && (
        <div className="flex items-start gap-2 border-l-2 border-red-600 bg-red-50/70 px-3.5 py-2.5 text-sm text-red-800" role="alert">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Map viewport */}
      <div className="relative border border-neutral-200 bg-neutral-50 overflow-hidden" style={{ minHeight: `${height}px` }}>
        {iframeUrl ? (
          <>
            <iframe
              ref={iframeRef}
              title="HSC Sky Map"
              src={iframeUrl}
              width="100%"
              height={height}
              className="w-full block"
              style={{ backgroundColor: '#0b0f19', minHeight: `${height}px` }}
              allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
            />
            {selection && (
              <div className="absolute bottom-3 left-3 z-10 border border-neutral-300 bg-white/95 px-2.5 py-1 text-xs font-mono text-neutral-900">
                {selection}
              </div>
            )}
          </>
        ) : mapInitError ? (
          <div className="flex flex-col items-center justify-center text-center px-6 py-20" style={{ minHeight: `${height}px` }}>
            <Compass className="w-6 h-6 text-neutral-400 mb-3 stroke-[1.5]" />
            <p className="font-serif text-lg text-neutral-900 mb-1">Sky map offline</p>
            <p className="text-sm text-neutral-500 max-w-sm leading-relaxed">{mapInitError}</p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-2.5" style={{ minHeight: `${height}px` }}>
            <Loader2 className="w-4 h-4 animate-spin text-neutral-600" />
            <span className="text-xs text-neutral-500">Connecting to HSC sky map…</span>
          </div>
        )}
      </div>

      {/* Nearby results table */}
      {nearbyGalaxies.length > 0 && (
        <div className="pt-2">
          <div className="flex items-baseline justify-between pb-2 border-b border-neutral-200">
            <span className="text-xs font-medium text-neutral-700">Nearby objects</span>
            <span className="text-xs font-mono text-neutral-500 tabular-nums">{nearbyGalaxies.length} found</span>
          </div>
          <div className="divide-y divide-neutral-100 max-h-56 overflow-y-auto">
            {nearbyGalaxies.map((galaxy) => {
              const isSelected = selectedGalaxyId === galaxy.id;
              return (
                <button
                  key={galaxy.id}
                  type="button"
                  onClick={() => handleGalaxySelect(galaxy)}
                  className={`w-full py-2.5 px-2 flex items-center justify-between text-left transition-colors text-xs ${
                    isSelected ? 'bg-neutral-900 text-white' : 'hover:bg-neutral-50 text-neutral-900'
                  }`}
                >
                  <span className="font-mono font-medium truncate pr-4">{galaxy.id}</span>
                  <span className={`font-mono tabular-nums shrink-0 ${isSelected ? 'text-neutral-300' : 'text-neutral-500'}`}>
                    RA {galaxy.ra.toFixed(4)}° · Dec {galaxy.dec.toFixed(4)}°
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default SkyMap;
