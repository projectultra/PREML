import React, { useEffect, useState } from 'react';
import { Download, ExternalLink, Copy, Check } from 'lucide-react';

interface Publication {
    id: string;
    type: string;
    date: string;
    title: string;
    authors: string;
    venue: string;
    details: { label: string; value: string; mono?: boolean }[];
    dataset: string;
    description: string;
    pdfUrl: string;
    pdfLabel: string;
    articleUrl: string;
    articleLabel: string;
    doi?: string;
    citationsUrl?: string;
    bibtex: string;
}

const publications: Publication[] = [
    {
        id: 'jaa-2026',
        type: 'Journal Article',
        date: 'April 13, 2026',
        title: 'Template-fitting meets deep learning: redshift estimation using physics-guided neural networks',
        authors:
            'Jonas Chris Ferrao, Dickson Dias, Pranav Naik, Glory D’cruz, Anish Naik, Siya Khandeparkar, Manisha Gokuldas Fal Dessai',
        venue: 'Journal of Astrophysics and Astronomy',
        dataset: 'GalaxyML',
        details: [
            { label: 'Journal', value: 'Journal of Astrophysics and Astronomy' },
            { label: 'Volume / Issue / Page', value: '47 (1), 28', mono: true },
            { label: 'Publisher', value: 'Springer India' },
            { label: 'Dataset', value: 'GalaxyML' },
            { label: 'DOI', value: '10.1007/s12036-026-10144-5', mono: true },
        ],
        description:
            'Accurate photometric redshift estimation is essential for large-scale cosmological surveys, enabling studies of galaxy evolution and the large-scale structure of the Universe, when spectroscopic measurements are impractical. Template fitting and machine learning are the two primary methods for estimating photometric redshifts, each with its own set of advantages and drawbacks. We present a hybrid framework that unifies the two through a Physics-Guided Neural Network (PGNN), integrating Spectral Energy Distribution (SED) templates with a multimodal deep learning architecture. The model combines Convolutional Neural Networks (CNNs) to extract morphological information from galaxy images, bidirectional LSTM (BiLSTM) layers to capture wavelength-ordered dependencies among photometric bands, and a cross-attention mechanism that adaptively fuses photometric and image-derived features.',
        pdfUrl: 'https://www.ias.ac.in/article/fulltext/joaa/047/0028',
        pdfLabel: 'PDF (ias.ac.in)',
        articleUrl: 'https://link.springer.com/article/10.1007/s12036-026-10144-5',
        articleLabel: 'View article',
        doi: '10.1007/s12036-026-10144-5',
        citationsUrl: 'https://scholar.google.com/scholar?oi=bibs&hl=en&cites=14147165053266589076&as_sdt=5',
        bibtex: `@article{ferrao2026template,
  title={Template-fitting meets deep learning: redshift estimation using physics-guided neural networks},
  author={Ferrao, Jonas Chris and Dias, Dickson and Naik, Pranav and D'cruz, Glory and Naik, Anish and Khandeparkar, Siya and Fal Dessai, Manisha Gokuldas},
  journal={Journal of Astrophysics and Astronomy},
  volume={47},
  number={1},
  pages={28},
  year={2026},
  publisher={Springer India},
  doi={10.1007/s12036-026-10144-5}
}`,
    },
    {
        id: 'arxiv-2025',
        type: 'Preprint',
        date: 'July 2025',
        title: 'Template-Fitting Meets Deep Learning: Redshift Estimation Using Physics-Guided Neural Networks',
        authors:
            'Jonas Chris Ferrao, Dickson Dias, Pranav Naik, Glory D’cruz, Anish Naik, Siya Khandeparkar, Manisha Gokuldas Fal Dessai',
        venue: 'arXiv',
        dataset: 'PREML (HSC-SSP PDR3 + SDSS DR18)',
        details: [
            { label: 'Repository', value: 'arXiv Preprint' },
            { label: 'Identifier', value: 'arXiv:2507.00866', mono: true },
            { label: 'Dataset', value: 'PREML (HSC-SSP PDR3 + SDSS DR18)' },
            { label: 'Dataset DOI', value: '10.5281/zenodo.15426393', mono: true },
        ],
        description:
            'Preprint version evaluating the physics-guided neural network framework on the PREML dataset (HSC-SSP PDR3 and SDSS DR18, with a multimodal subset of 395,585 galaxies).',
        pdfUrl: 'https://arxiv.org/pdf/2507.00866',
        pdfLabel: 'PDF (arXiv)',
        articleUrl: 'https://arxiv.org/abs/2507.00866',
        articleLabel: 'View on arXiv',
        bibtex: `@article{ferrao2025preml,
  title={Template-Fitting Meets Deep Learning: Redshift Estimation Using Physics-Guided Neural Networks},
  author={Ferrao, Jonas Chris and Dias, Dickson and Naik, Pranav and D'Cruz, Glory and Naik, Anish and Khandeparkar, Siya and Fal Dessai, Manisha Gokuldas},
  journal={arXiv preprint arXiv:2507.00866},
  year={2025}
}`,
    },
];

const Publications: React.FC = () => {
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const [citationCounts, setCitationCounts] = useState<Record<string, number>>({});

    useEffect(() => {
        const controller = new AbortController();

        publications.forEach(async (pub) => {
            if (!pub.doi) return;
            try {
                const res = await fetch(
                    `https://api.openalex.org/works/https://doi.org/${encodeURIComponent(pub.doi)}`,
                    { signal: controller.signal }
                );
                if (!res.ok) return;
                const data = await res.json();
                if (typeof data?.cited_by_count === 'number') {
                    setCitationCounts((prev) => ({ ...prev, [pub.id]: data.cited_by_count }));
                }
            } catch {
                // Fall back cleanly to the plain Citations link
            }
        });

        return () => controller.abort();
    }, []);

    const handleCopyBibtex = async (id: string, bibtex: string) => {
        try {
            await navigator.clipboard.writeText(bibtex);
            setCopiedId(id);
            setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2000);
        } catch {
            setCopiedId(null);
        }
    };

    return (
        <div className="space-y-14 max-w-4xl">
            <header className="border-b border-neutral-900 pb-6 space-y-3">
                <h1 className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-neutral-900 leading-tight">
                    Publications
                </h1>
                <p className="text-base text-neutral-600 leading-relaxed">
                    Peer-reviewed research and preprint versions from the PREML project.
                </p>
            </header>

            <div className="divide-y divide-neutral-200">
                {publications.map((pub) => (
                    <article key={pub.id} className="py-10 first:pt-0 space-y-6">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500">
                            <span className="font-mono">
                                {pub.type} · {pub.date}
                            </span>
                            {pub.citationsUrl && (
                                <a
                                    href={pub.citationsUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-mono hover:text-neutral-900 transition-colors"
                                >
                                    {typeof citationCounts[pub.id] === 'number'
                                        ? `Cited by ${citationCounts[pub.id]}`
                                        : 'Citations'}
                                </a>
                            )}
                        </div>

                        <div className="space-y-2">
                            <h2 className="font-serif text-2xl sm:text-3xl font-normal tracking-tight text-neutral-900 leading-snug">
                                <a
                                    href={pub.articleUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="hover:underline underline-offset-4 decoration-neutral-400"
                                >
                                    {pub.title}
                                </a>
                            </h2>
                            <p className="text-sm text-neutral-700 leading-relaxed">{pub.authors}</p>
                        </div>

                        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-5 py-5 border-y border-neutral-200 text-xs">
                            {pub.details.map((item) => (
                                <div key={item.label}>
                                    <dt className="text-neutral-500 mb-1">{item.label}</dt>
                                    <dd
                                        className={`text-neutral-900 ${
                                            item.mono ? 'font-mono break-all' : 'font-medium'
                                        }`}
                                    >
                                        {item.value}
                                    </dd>
                                </div>
                            ))}
                        </dl>

                        <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
                            {pub.description}
                        </p>

                        <div className="flex flex-wrap items-center gap-3 pt-1">
                            <a
                                href={pub.pdfUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn-solid"
                            >
                                <Download className="w-3.5 h-3.5" />
                                {pub.pdfLabel}
                            </a>
                            <a
                                href={pub.articleUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn-outline"
                            >
                                {pub.articleLabel}
                                <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                        </div>

                        <div className="space-y-2.5 pt-3">
                            <div className="flex items-center justify-between gap-4">
                                <h3 className="text-xs font-medium text-neutral-500">BibTeX</h3>
                                <button
                                    type="button"
                                    onClick={() => handleCopyBibtex(pub.id, pub.bibtex)}
                                    className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 hover:text-neutral-900 transition-colors"
                                >
                                    {copiedId === pub.id ? (
                                        <>
                                            <Check className="w-3.5 h-3.5" />
                                            Copied
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="w-3.5 h-3.5" />
                                            Copy BibTeX
                                        </>
                                    )}
                                </button>
                            </div>
                            <pre className="bg-neutral-50 border border-neutral-200 p-4 font-mono text-xs text-neutral-800 overflow-x-auto leading-relaxed">
                                {pub.bibtex}
                            </pre>
                        </div>
                    </article>
                ))}
            </div>
        </div>
    );
};

export default Publications;
