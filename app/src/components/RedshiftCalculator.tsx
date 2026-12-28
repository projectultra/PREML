import React, { useState, useEffect } from 'react';
import { Loader2, AlertCircle } from 'lucide-react';

interface MagnitudeValues {
  g: number;
  r: number;
  i: number;
  z: number;
  y: number;
}

interface GalaxyDetails {
  g_mag: number | null;
  r_mag: number | null;
  i_mag: number | null;
  z_mag: number | null;
  y_mag: number | null;
}

interface RedshiftCalculatorProps {
  externalMagnitudes: GalaxyDetails | null;
  isDetailsLoading: boolean;
}

const RedshiftCalculator: React.FC<RedshiftCalculatorProps> = ({
  externalMagnitudes,
  isDetailsLoading,
}) => {
  const [magnitudes, setMagnitudes] = useState<MagnitudeValues>({
    g: 20.8,
    r: 19.5,
    i: 19.2,
    z: 18.9,
    y: 18.7,
  });
  const [calculatedRedshift, setCalculatedRedshift] = useState<number | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (externalMagnitudes && !isDetailsLoading) {
      setMagnitudes({
        g: externalMagnitudes.g_mag ?? 0,
        r: externalMagnitudes.r_mag ?? 0,
        i: externalMagnitudes.i_mag ?? 0,
        z: externalMagnitudes.z_mag ?? 0,
        y: externalMagnitudes.y_mag ?? 0,
      });
      setCalculatedRedshift(null);
      setError(null);
    }
  }, [externalMagnitudes, isDetailsLoading]);

  const calculatePhotometricRedshift = async () => {
    setIsCalculating(true);
    setCalculatedRedshift(null);
    setError(null);
    try {
      const response = await fetch('/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: [
            magnitudes.g,
            magnitudes.r,
            magnitudes.i,
            magnitudes.z,
            magnitudes.y,
          ],
        }),
      });
      if (!response.ok) {
        throw new Error('Inference service returned an error.');
      }
      const result = await response.json();
      const redshift =
        Array.isArray(result.prediction) && result.prediction.length > 0
          ? result.prediction[0]
          : result.prediction;
      setCalculatedRedshift(Number(redshift));
    } catch {
      setCalculatedRedshift(null);
      setError('Could not reach the inference endpoint. Ensure the backend service is running.');
    } finally {
      setIsCalculating(false);
    }
  };

  const handleInputChange =
    (filter: keyof MagnitudeValues) =>
      (e: React.ChangeEvent<HTMLInputElement>) => {
        setMagnitudes((prev) => ({
          ...prev,
          [filter]: parseFloat(e.target.value) || 0,
        }));
        setCalculatedRedshift(null);
        setError(null);
      };

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <p className="text-xs text-neutral-500">
          HSC cModel magnitudes across five bands.
        </p>
        <div className="divide-y divide-neutral-100">
          {(['g', 'r', 'i', 'z', 'y'] as const).map((filter) => (
            <div key={filter} className="flex items-center justify-between py-2 gap-4">
              <label
                htmlFor={`mag-${filter}`}
                className="text-sm font-mono font-medium text-neutral-700 w-10 shrink-0"
              >
                {filter}
              </label>
              <div className="flex-1 relative">
                <input
                  id={`mag-${filter}`}
                  type="number"
                  value={magnitudes[filter]}
                  onChange={handleInputChange(filter)}
                  className="field-input pr-12 tabular-nums font-mono text-right"
                  step="0.1"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-neutral-400 pointer-events-none">
                  mag
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 border-l-2 border-red-600 bg-red-50/70 px-3 py-2 text-xs text-red-800" role="alert">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="button"
        onClick={calculatePhotometricRedshift}
        disabled={isCalculating}
        className="btn-solid w-full"
      >
        {isCalculating ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Estimating…
          </>
        ) : (
          'Estimate redshift'
        )}
      </button>

      {/* Output */}
      <div className="pt-5 border-t border-neutral-900">
        <div className="flex items-baseline justify-between mb-2">
          <span className="text-xs text-neutral-500">Estimated redshift (z)</span>
        </div>
        {calculatedRedshift !== null ? (
          <div className="font-serif text-5xl tracking-tight text-neutral-900 tabular-nums">
            {calculatedRedshift.toFixed(4)}
          </div>
        ) : (
          <div className="text-sm text-neutral-400">—</div>
        )}
      </div>
    </div>
  );
};

export default RedshiftCalculator;
