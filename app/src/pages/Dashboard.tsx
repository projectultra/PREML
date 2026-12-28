import React, { useState } from 'react';
import RedshiftCalculator from '../components/RedshiftCalculator';
import SkyMap from '../components/SkyMap';
import GalaxyDetails from '../components/GalaxyDetails';
import axios from 'axios';

import { GalaxyDetailsInterface, CutoutImage } from '../types';

const Dashboard: React.FC = () => {
    const [selectedGalaxy, setSelectedGalaxy] = useState<GalaxyDetailsInterface | null>(null);
    const [isDetailsLoading, setIsDetailsLoading] = useState(false);
    const [cutoutImages, setCutoutImages] = useState<CutoutImage[]>([]);
    const [isCutoutsLoading, setIsCutoutsLoading] = useState(false);
    const apiBaseUrl = '';

    const handleGalaxySelect = async (details: GalaxyDetailsInterface | null, isLoading: boolean) => {
        setSelectedGalaxy(details);
        setIsDetailsLoading(isLoading);
        setCutoutImages([]);
        setIsCutoutsLoading(true);

        if (details && details.ra !== null && details.dec !== null && !isLoading) {
            const bands = ['HSC-G', 'HSC-R', 'HSC-I', 'HSC-Z', 'HSC-Y'];
            try {
                const response = await axios.post(`${apiBaseUrl}/api/fetchCutout`, {
                    ra: details.ra,
                    dec: details.dec,
                    bands,
                });
                const cutouts: CutoutImage[] = response.data.cutouts.map((cutout: any) => ({
                    url: cutout.image || '',
                    filter: cutout.filter,
                    error: cutout.error,
                }));
                setCutoutImages(cutouts);
            } catch (error) {
                console.error('Failed to fetch cutouts:', error);
                setCutoutImages(bands.map((filter) => ({ filter, url: '', error: 'Failed to load cutout' })));
            } finally {
                setIsCutoutsLoading(false);
            }
        } else {
            setIsCutoutsLoading(false);
        }
    };

    return (
        <div className="space-y-10">
            {/* Editorial Title Block */}
            <header className="border-b border-neutral-900 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="space-y-2 max-w-2xl">
                    <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] font-normal tracking-tight text-neutral-900 leading-[1.1]">
                        Photometric Redshift Explorer
                    </h1>
                    <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
                        Query HSC-SSP PDR3 sky coordinates, inspect five-band galaxy cutouts, and estimate photometric redshift.
                    </p>
                </div>
                <div className="text-xs font-mono text-neutral-500 shrink-0">
                    HSC-SSP / J2000
                </div>
            </header>

            {/* Open Two-Column Workbench */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
                {/* Left: Sky Map + Galaxy Analysis */}
                <div className="lg:col-span-8 space-y-12">
                    <section className="space-y-4">
                        <div className="flex items-baseline justify-between border-b border-neutral-200 pb-2.5">
                            <h2 className="text-sm font-semibold text-neutral-900">Sky map</h2>
                            <span className="text-xs font-mono text-neutral-500">Pan-STARRS / Equirectangular</span>
                        </div>
                        <SkyMap width={800} height={480} onGalaxySelect={handleGalaxySelect} />
                    </section>

                    <section className="space-y-4">
                        <div className="flex items-baseline justify-between border-b border-neutral-200 pb-2.5">
                            <h2 className="text-sm font-semibold text-neutral-900">Selected object</h2>
                            {selectedGalaxy && (
                                <span className="text-xs font-mono text-neutral-500">HSC-SSP PDR3</span>
                            )}
                        </div>
                        <GalaxyDetails
                            galaxy={selectedGalaxy}
                            cutoutImages={cutoutImages}
                            isLoading={isDetailsLoading}
                            isCutoutsLoading={isCutoutsLoading}
                        />
                    </section>
                </div>

                {/* Right: Redshift Estimator */}
                <aside className="lg:col-span-4 lg:border-l lg:border-neutral-200 lg:pl-10 lg:sticky lg:top-24 space-y-5">
                    <div className="border-b border-neutral-200 pb-2.5">
                        <h2 className="text-sm font-semibold text-neutral-900">Redshift estimator</h2>
                    </div>
                    <RedshiftCalculator
                        externalMagnitudes={
                            selectedGalaxy
                                ? {
                                    g_mag: selectedGalaxy.g_mag,
                                    r_mag: selectedGalaxy.r_mag,
                                    i_mag: selectedGalaxy.i_mag,
                                    z_mag: selectedGalaxy.z_mag,
                                    y_mag: selectedGalaxy.y_mag,
                                }
                                : null
                        }
                        isDetailsLoading={isDetailsLoading}
                    />
                    <p className="text-xs text-neutral-500 leading-relaxed pt-4 border-t border-neutral-100">
                        Estimates redshift from five-band HSC-SSP PDR3 cModel magnitudes.
                    </p>
                </aside>
            </div>
        </div>
    );
};

export default Dashboard;
