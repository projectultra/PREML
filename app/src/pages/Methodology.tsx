import React from 'react';

const ArchitectureDiagram: React.FC = () => (
    <figure className="border border-neutral-200 bg-neutral-50/40 p-5 sm:p-8 overflow-x-auto">
        <svg
            viewBox="0 0 920 280"
            className="w-full min-w-[680px] h-auto block font-sans"
            role="img"
            aria-label="Multimodal Physics-Guided Neural Network architecture diagram"
        >
            <defs>
                <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#171717" />
                </marker>
                <marker id="arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#737373" />
                </marker>
            </defs>

            {/* Top Branch: Image Cutouts -> CNN */}
            <g transform="translate(24, 34)">
                {/* Layered cutout stack */}
                <rect x="8" y="0" width="44" height="44" fill="#fff" stroke="#d4d4d4" strokeWidth="1" />
                <rect x="4" y="4" width="44" height="44" fill="#fff" stroke="#a3a3a3" strokeWidth="1" />
                <rect x="0" y="8" width="44" height="44" fill="#171717" stroke="#171717" strokeWidth="1" />
                <circle cx="22" cy="30" r="9" fill="none" stroke="#fff" strokeWidth="0.9" opacity="0.5" />
                <circle cx="22" cy="30" r="3" fill="#fff" opacity="0.95" />
                <text x="26" y="72" textAnchor="middle" fontSize="11" fontWeight="500" fill="#171717">5-band cutouts</text>
                <text x="26" y="86" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="#737373">5 × 64 × 64</text>
            </g>

            <line x1="86" y1="64" x2="152" y2="64" stroke="#171717" strokeWidth="1.2" markerEnd="url(#arrow)" />

            <g transform="translate(158, 34)">
                <rect width="144" height="60" fill="#ffffff" stroke="#171717" strokeWidth="1.2" />
                <text x="72" y="27" textAnchor="middle" fontSize="12" fontWeight="600" fill="#171717">CNN Backbone</text>
                <text x="72" y="44" textAnchor="middle" fontSize="10" fill="#525252">Conv2d + MaxPool</text>
            </g>

            <path d="M 302 64 L 350 64 L 350 118 L 384 118" fill="none" stroke="#171717" strokeWidth="1.2" markerEnd="url(#arrow)" />
            <text x="342" y="56" textAnchor="end" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="#737373">K, V</text>

            {/* Bottom Branch: Photometry -> BiLSTM */}
            <g transform="translate(24, 166)">
                {['g', 'r', 'i', 'z', 'y'].map((band, i) => (
                    <g key={band} transform={`translate(${i * 11}, 0)`}>
                        <rect width="9" height="46" fill={i === 2 ? '#171717' : '#e5e5e5'} stroke="#171717" strokeWidth="0.7" />
                        <text x="4.5" y="60" textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" fill="#525252">{band}</text>
                    </g>
                ))}
                <text x="26" y="78" textAnchor="middle" fontSize="11" fontWeight="500" fill="#171717">Photometry</text>
                <text x="26" y="92" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="#737373">cModel mags</text>
            </g>

            <line x1="86" y1="190" x2="152" y2="190" stroke="#171717" strokeWidth="1.2" markerEnd="url(#arrow)" />

            <g transform="translate(158, 160)">
                <rect width="144" height="60" fill="#ffffff" stroke="#171717" strokeWidth="1.2" />
                <text x="72" y="27" textAnchor="middle" fontSize="12" fontWeight="600" fill="#171717">BiLSTM Encoder</text>
                <text x="72" y="44" textAnchor="middle" fontSize="10" fill="#525252">Projection + Dropout</text>
            </g>

            <path d="M 302 190 L 350 190 L 350 136 L 384 136" fill="none" stroke="#171717" strokeWidth="1.2" markerEnd="url(#arrow)" />
            <text x="342" y="205" textAnchor="end" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="#737373">Q</text>

            {/* Cross-Attention Bridge */}
            <g transform="translate(390, 86)">
                <rect width="166" height="82" fill="#171717" />
                <text x="83" y="34" textAnchor="middle" fontSize="12" fontWeight="600" fill="#ffffff">Cross-Attention</text>
                <text x="83" y="51" textAnchor="middle" fontSize="10" fill="#d4d4d4">Stacked multi-head</text>
                <text x="83" y="65" textAnchor="middle" fontSize="10" fill="#a3a3a3">photometric ↔ image</text>
            </g>

            {/* Arrows to Heads */}
            <path d="M 556 127 L 594 127 L 594 64 L 626 64" fill="none" stroke="#171717" strokeWidth="1.2" markerEnd="url(#arrow)" />
            <line x1="556" y1="127" x2="626" y2="127" stroke="#171717" strokeWidth="1.2" markerEnd="url(#arrow)" />
            <path d="M 556 127 L 594 127 L 594 190 L 626 190" fill="none" stroke="#171717" strokeWidth="1.2" markerEnd="url(#arrow)" />

            {/* Output Heads */}
            <g transform="translate(632, 38)">
                <rect width="136" height="50" fill="#ffffff" stroke="#171717" strokeWidth="1.2" />
                <text x="68" y="22" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#171717">Redshift (μ)</text>
                <text x="68" y="37" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="#737373">Softplus head</text>
            </g>

            <g transform="translate(632, 102)">
                <rect width="136" height="50" fill="#ffffff" stroke="#171717" strokeWidth="1.2" />
                <text x="68" y="22" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#171717">Uncertainty (σ²)</text>
                <text x="68" y="37" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="#737373">Aleatoric head</text>
            </g>

            <g transform="translate(632, 166)">
                <rect width="136" height="50" fill="#ffffff" stroke="#525252" strokeWidth="1" strokeDasharray="3 2" />
                <text x="68" y="22" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#171717">SED Templates</text>
                <text x="68" y="37" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="#737373">Class weights</text>
            </g>

            {/* Physics Prior Box */}
            <path d="M 768 191 L 800 191" fill="none" stroke="#737373" strokeWidth="1.1" strokeDasharray="3 2" markerEnd="url(#arrow-muted)" />
            <g transform="translate(806, 152)">
                <rect width="94" height="78" fill="#ffffff" stroke="#737373" strokeWidth="1" strokeDasharray="3 2" />
                <text x="47" y="28" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#171717">Synthetic</text>
                <text x="47" y="42" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#171717">Flux Loss</text>
                <text x="47" y="60" textAnchor="middle" fontSize="9.5" fill="#737373">Filter integration</text>
            </g>
            <path d="M 853 152 L 853 63 L 774 63" fill="none" stroke="#737373" strokeWidth="1.1" strokeDasharray="3 2" markerEnd="url(#arrow-muted)" />
            <text x="846" y="102" textAnchor="end" fontSize="9" fill="#737373">z prior</text>
        </svg>
        <figcaption className="mt-4 pt-3 border-t border-neutral-200 text-xs text-neutral-500">
            Multimodal Physics-Guided Neural Network (PGNN): image cutouts and wavelength-ordered photometry fuse via stacked cross-attention before predicting redshift, uncertainty, and SED template weights constrained by synthetic flux integration.
        </figcaption>
    </figure>
);

const Methodology: React.FC = () => {
    const blocks = [
        {
            title: 'Magnitude block',
            description:
                'Projects five-band cModel magnitudes into a bidirectional LSTM (BiLSTM) to capture wavelength-ordered dependencies across bands, followed by projection and dropout.',
        },
        {
            title: 'Image block',
            description:
                'Extracts spatial morphology features from five-band 64 × 64 pixel cutouts using 2D convolutional layers and max pooling.',
        },
        {
            title: 'Cross-attention bridge',
            description:
                'Stacked multi-head cross-attention layers let photometric queries selectively attend to spatial image keys and values.',
        },
    ];

    const pipelineSteps = [
        {
            title: 'SED template embedding',
            description:
                'Predicts probabilities over rest-frame Spectral Energy Distribution template classes to assemble a weighted galaxy spectrum.',
        },
        {
            title: 'Synthetic flux generation',
            description:
                'Redshifts the modeled SED and integrates it across HSC filter transmission curves to compute synthetic band fluxes.',
        },
        {
            title: 'Bayesian uncertainty',
            description:
                'Bayesian output layers estimate aleatoric uncertainty alongside every photometric redshift prediction.',
        },
    ];

    const metrics = [
        { label: 'RMS error', value: '0.0507', detail: 'Root mean square error' },
        { label: 'Bias', value: '0.0028', detail: 'Systematic offset' },
        { label: 'Outlier rate', value: '0.13%', detail: '3-sigma catastrophic outliers' },
    ];

    return (
        <div className="space-y-14">
            <header className="border-b border-neutral-900 pb-6 max-w-3xl space-y-3">
                <h1 className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-neutral-900 leading-tight">
                    Physics-Guided Methodology
                </h1>
                <p className="text-base text-neutral-600 leading-relaxed">
                    PREML unifies Spectral Energy Distribution (SED) template fitting with deep learning in a multimodal
                    physics-guided neural network. Embedding physical priors into the architecture yields stronger accuracy
                    and interpretability than purely data-driven approaches.
                </p>
            </header>

            <ArchitectureDiagram />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
                <div className="lg:col-span-8 space-y-12">
                    <section className="space-y-5">
                        <h2 className="text-xs font-medium text-neutral-500 border-b border-neutral-200 pb-2.5">
                            Multimodal PGNN architecture
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                            {blocks.map((block) => (
                                <div key={block.title} className="space-y-2">
                                    <h3 className="font-serif text-lg text-neutral-900">{block.title}</h3>
                                    <p className="text-sm text-neutral-600 leading-relaxed">{block.description}</p>
                                </div>
                            ))}
                        </div>
                    </section>

                    <section className="space-y-1">
                        <h2 className="text-xs font-medium text-neutral-500 border-b border-neutral-200 pb-2.5 mb-4">
                            Physics integration pipeline
                        </h2>
                        <div className="divide-y divide-neutral-200">
                            {pipelineSteps.map((step) => (
                                <div key={step.title} className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6">
                                    <h3 className="sm:col-span-4 text-sm font-medium text-neutral-900">{step.title}</h3>
                                    <p className="sm:col-span-8 text-sm text-neutral-600 leading-relaxed">{step.description}</p>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>

                <aside className="lg:col-span-4 lg:border-l lg:border-neutral-200 lg:pl-10 space-y-8">
                    <section>
                        <h2 className="text-xs font-medium text-neutral-500 border-b border-neutral-200 pb-2.5">
                            Validation metrics
                        </h2>
                        <dl className="divide-y divide-neutral-200">
                            {metrics.map((metric) => (
                                <div key={metric.label} className="py-5">
                                    <dt className="text-xs text-neutral-500">{metric.label}</dt>
                                    <dd className="font-serif text-4xl tracking-tight text-neutral-900 tabular-nums mt-1">
                                        {metric.value}
                                    </dd>
                                    <p className="text-xs text-neutral-500 mt-1">{metric.detail}</p>
                                </div>
                            ))}
                        </dl>
                    </section>
                </aside>
            </div>
        </div>
    );
};

export default Methodology;
