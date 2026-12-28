import React from 'react';
import { Loader2 } from 'lucide-react';

interface GalaxyDetailsProps {
  galaxy: {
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
  } | null;
  cutoutImages: { url: string; filter: string; error?: string }[];
  isLoading: boolean;
  isCutoutsLoading: boolean;
}

const GalaxyDetails: React.FC<GalaxyDetailsProps> = ({ galaxy, cutoutImages, isLoading, isCutoutsLoading }) => {
  if (isLoading) {
    return (
      <div className="flex items-center gap-2.5 py-10 text-sm text-neutral-500">
        <Loader2 className="w-4 h-4 animate-spin" />
        Loading galaxy photometry…
      </div>
    );
  }

  if (!galaxy) {
    return (
      <p className="py-8 text-sm text-neutral-500">
        No object selected. Search by RA/Dec above and choose a galaxy to inspect its properties and five-band cutouts.
      </p>
    );
  }

  const stats = [
    { label: 'Object ID', value: galaxy.object_id },
    { label: 'RA', value: galaxy.ra !== null ? `${galaxy.ra.toFixed(6)}°` : '—' },
    { label: 'Dec', value: galaxy.dec !== null ? `${galaxy.dec.toFixed(6)}°` : '—' },
    { label: 'Spec-z', value: galaxy.redshift !== null ? galaxy.redshift.toFixed(4) : 'N/A' },
    { label: 'Morphology', value: galaxy.morphology || 'Unknown' },
  ];

  return (
    <div className="space-y-8">
      <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6 py-2">
        {stats.map((stat) => (
          <div key={stat.label}>
            <dt className="text-xs text-neutral-500 mb-1">{stat.label}</dt>
            <dd className="text-sm font-mono font-medium text-neutral-900 tabular-nums truncate">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="space-y-3">
        <h3 className="text-xs font-medium text-neutral-500">Multispectral cutouts</h3>

        {isCutoutsLoading ? (
          <div className="flex items-center gap-2.5 py-8 text-xs text-neutral-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            Fetching HSC cutout bands…
          </div>
        ) : cutoutImages.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {cutoutImages.map((img, idx) => (
              <figure key={idx} className="space-y-1.5">
                <div className="aspect-square relative bg-neutral-950 border border-neutral-200 overflow-hidden">
                  {img.url ? (
                    <img
                      src={img.url}
                      alt={`${img.filter} band cutout`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center p-3 text-center bg-neutral-50">
                      <span className="text-xs text-neutral-400">{img.error || 'Unavailable'}</span>
                    </div>
                  )}
                </div>
                <figcaption className="text-xs font-mono text-neutral-600">{img.filter}</figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <p className="py-6 text-sm text-neutral-500">No cutout images available for this object.</p>
        )}
      </div>
    </div>
  );
};

export default GalaxyDetails;
