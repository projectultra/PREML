import React from 'react';
import { ExternalLink } from 'lucide-react';

const composition = [
    { label: 'SDSS galaxies', count: 2790253, color: 'bg-neutral-900' },
    { label: 'SDSS stars', count: 962162, color: 'bg-neutral-600' },
    { label: 'SDSS quasars', count: 866338, color: 'bg-neutral-400' },
    { label: 'HSC PDR3 galaxies', count: 816743, color: 'bg-neutral-200' },
];

const totalPhotometric = composition.reduce((sum, item) => sum + item.count, 0);

const SpectralCoverageChart: React.FC = () => {
    const minNm = 320;
    const maxNm = 1080;
    const toX = (nm: number) => ((nm - minNm) / (maxNm - minNm)) * 100;

    const sdss = [
        { band: 'u', from: 325, to: 390 },
        { band: 'g', from: 405, to: 545 },
        { band: 'r', from: 560, to: 690 },
        { band: 'i', from: 695, to: 830 },
        { band: 'z', from: 825, to: 990 },
    ];

    const hsc = [
        { band: 'g', from: 410, to: 545 },
        { band: 'r', from: 555, to: 695 },
        { band: 'i', from: 700, to: 845 },
        { band: 'z', from: 845, to: 940 },
        { band: 'y', from: 940, to: 1050 },
    ];

    const ticks = [400, 550, 700, 850, 1000];

    return (
        <figure className="space-y-4">
            <div className="space-y-4 pt-1">
                <div className="space-y-1.5">
                    <div className="text-xs text-neutral-500">HSC-SSP (multimodal subset)</div>
                    <div className="relative h-8 bg-neutral-100">
                        {hsc.map((b) => (
                            <div
                                key={b.band}
                                style={{ left: `${toX(b.from)}%`, width: `${toX(b.to) - toX(b.from)}%` }}
                                className="absolute top-0 bottom-0 bg-neutral-900 border-r border-white flex items-center justify-center text-[11px] font-mono text-white"
                            >
                                {b.band}
                            </div>
                        ))}
                    </div>
                </div>

                <div className="space-y-1.5">
                    <div className="text-xs text-neutral-500">SDSS DR18 (photometric catalog)</div>
                    <div className="relative h-8 bg-neutral-100">
                        {sdss.map((b) => (
                            <div
                                key={b.band}
                                style={{ left: `${toX(b.from)}%`, width: `${toX(b.to) - toX(b.from)}%` }}
                                className="absolute top-0 bottom-0 bg-neutral-500 border-r border-white flex items-center justify-center text-[11px] font-mono text-white"
                            >
                                {b.band}
                            </div>
                        ))}
                    </div>
                </div>

                <div className="relative h-5 border-t border-neutral-300">
                    {ticks.map((t) => (
                        <div
                            key={t}
                            style={{ left: `${toX(t)}%` }}
                            className="absolute -translate-x-1/2 top-1 text-[10px] font-mono text-neutral-400 tabular-nums"
                        >
                            {t} nm
                        </div>
                    ))}
                </div>
            </div>
            <figcaption className="text-xs text-neutral-500 leading-relaxed">
                Approximate optical to near-infrared filter spans. The multimodal subset uses HSC <span className="font-mono">grizy</span>; the combined catalog spans <span className="font-mono">ugriz + grizy</span>.
            </figcaption>
        </figure>
    );
};

const Dataset: React.FC = () => {
    const metrics = [
        { label: 'Total catalog objects', value: '5,830,934', sub: 'Aggregated photometric rows' },
        { label: 'Multimodal sample', value: '395,585', sub: 'HSC images + photometry' },
        { label: 'SDSS DR18 coverage', value: '4.6M+', sub: 'Galaxies, quasars, and stars' },
        { label: 'HSC PDR3 rows', value: '816,743', sub: 'Deep galaxy photometry' },
    ];

    const files = [
        { path: 'HSC_PDR3/galaxy_photometry.csv', description: 'HSC deep photometry (galaxies)', count: '816,743 rows' },
        { path: 'SDSS_DR18/galaxy_photometry.csv', description: 'SDSS galaxy catalog', count: '2,790,253 rows' },
        { path: 'SDSS_DR18/quasar_photometry.csv', description: 'SDSS quasar catalog', count: '866,338 rows' },
        { path: 'SDSS_DR18/star_photometry.csv', description: 'SDSS star catalog', count: '962,162 rows' },
        { path: 'HSC Photometry.csv', description: 'Multimodal base (photometry)', count: '395,585 rows' },
        { path: 'HSC Images.zip', description: 'Multimodal base (5-band .npy cutouts)', count: '395,585 files' },
    ];

    const qualityChecks = [
        { label: 'Photometric accuracy', value: '99.8%', detail: 'After quality cuts (flags == 0)' },
        { label: 'Spectroscopic reliability', value: 'z_conf > 0.9', detail: 'High-confidence SDSS and HSC subset' },
        { label: 'Image consistency', value: '64 × 64 px', detail: 'Normalized .npy cutout frames' },
    ];

    return (
        <div className="space-y-14">
            <header className="border-b border-neutral-900 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="max-w-3xl space-y-3">
                    <h1 className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-neutral-900 leading-tight">
                        Dataset Inventory
                    </h1>
                    <p className="text-base text-neutral-600 leading-relaxed">
                        The <span className="font-medium text-neutral-900">PREML</span> dataset combines HSC-SSP PDR3 and SDSS DR18 into a multi-survey catalog of over 5.8 million objects, with a core multimodal subset pairing five-band cutouts and photometry for 395,585 galaxies.
                    </p>
                    <p className="text-xs font-mono text-neutral-500">DOI: 10.5281/zenodo.15426393</p>
                </div>
                <a
                    href="https://zenodo.org/record/15426393"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-solid shrink-0 self-start md:self-auto"
                >
                    Access on Zenodo
                    <ExternalLink className="w-3.5 h-3.5" />
                </a>
            </header>

            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                {metrics.map((item) => (
                    <div key={item.label} className="border-t border-neutral-200 pt-4">
                        <dt className="text-xs text-neutral-500">{item.label}</dt>
                        <dd className="font-serif text-3xl tracking-tight text-neutral-900 tabular-nums mt-1">
                            {item.value}
                        </dd>
                        <p className="text-xs text-neutral-500 mt-1">{item.sub}</p>
                    </div>
                ))}
            </dl>

            {/* Proportional Composition Bar */}
            <section className="space-y-4">
                <div className="flex items-baseline justify-between border-b border-neutral-200 pb-2.5">
                    <h2 className="text-xs font-medium text-neutral-500">Photometric catalog composition</h2>
                    <span className="text-xs font-mono text-neutral-500 tabular-nums">
                        {totalPhotometric.toLocaleString()} rows
                    </span>
                </div>
                <div className="flex h-7 w-full overflow-hidden border border-neutral-200">
                    {composition.map((item) => (
                        <div
                            key={item.label}
                            style={{ width: `${(item.count / totalPhotometric) * 100}%` }}
                            className={`${item.color} h-full border-r border-white last:border-r-0`}
                            title={`${item.label}: ${item.count.toLocaleString()}`}
                        />
                    ))}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                    {composition.map((item) => (
                        <div key={item.label} className="flex items-center gap-2">
                            <span className={`w-2.5 h-2.5 shrink-0 ${item.color} border border-neutral-300`} />
                            <div className="min-w-0">
                                <span className="block text-neutral-900 truncate">{item.label}</span>
                                <span className="font-mono text-neutral-500 tabular-nums">
                                    {((item.count / totalPhotometric) * 100).toFixed(1)}% · {item.count.toLocaleString()}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <section className="space-y-3">
                <h2 className="text-xs font-medium text-neutral-500 border-b border-neutral-200 pb-2.5">
                    Repository contents
                </h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-neutral-900 text-xs font-medium text-neutral-500">
                                <th className="py-3 pr-6">File path</th>
                                <th className="py-3 pr-6">Description</th>
                                <th className="py-3 text-right">Records</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-200 text-sm">
                            {files.map((row) => (
                                <tr key={row.path}>
                                    <td className="py-3.5 pr-6 font-mono text-xs text-neutral-900 whitespace-nowrap">
                                        {row.path}
                                    </td>
                                    <td className="py-3.5 pr-6 text-neutral-600">{row.description}</td>
                                    <td className="py-3.5 text-right font-mono text-xs text-neutral-500 tabular-nums whitespace-nowrap">
                                        {row.count}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pt-4">
                <section className="lg:col-span-6 space-y-2">
                    <h2 className="text-xs font-medium text-neutral-500 border-b border-neutral-200 pb-2.5">
                        Quality benchmarks
                    </h2>
                    <dl className="divide-y divide-neutral-200">
                        {qualityChecks.map((item) => (
                            <div key={item.label} className="py-4 flex items-baseline justify-between gap-6">
                                <div>
                                    <dt className="text-sm font-medium text-neutral-900">{item.label}</dt>
                                    <p className="text-xs text-neutral-500 mt-0.5">{item.detail}</p>
                                </div>
                                <dd className="font-mono text-xs font-medium text-neutral-900 tabular-nums shrink-0">
                                    {item.value}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </section>

                <section className="lg:col-span-6 lg:border-l lg:border-neutral-200 lg:pl-10 space-y-4">
                    <h2 className="text-xs font-medium text-neutral-500 border-b border-neutral-200 pb-2.5">
                        Spectral band coverage
                    </h2>
                    <SpectralCoverageChart />
                </section>
            </div>
        </div>
    );
};

export default Dataset;
