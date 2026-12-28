import React from 'react';
import { Link } from 'react-router-dom';

const researchers = [
    { name: 'Jonas Chris Ferrao', role: 'Lead researcher' },
    { name: 'Dickson Dias', role: 'Researcher' },
    { name: 'Pranav Naik', role: 'Researcher' },
    { name: "Glory D’cruz", role: 'Researcher' },
    { name: 'Anish Naik', role: 'Researcher' },
];

const guides = [
    { name: 'Siya Khandeparkar', role: 'Project guide' },
    { name: 'Manisha Gokuldas Fal Dessai', role: 'Project guide' },
];

const About: React.FC = () => {
    return (
        <div className="space-y-14">
            <header className="border-b border-neutral-900 pb-6 max-w-3xl space-y-3">
                <h1 className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-neutral-900 leading-tight">
                    About PREML
                </h1>
                <p className="text-base text-neutral-600 leading-relaxed">
                    PREML (Photometric Redshift Estimation with Machine Learning) is an open astrophysics and machine learning research project uniting physical SED template-fitting priors with multimodal neural networks for large-scale sky surveys.
                </p>
                <div className="flex flex-wrap gap-5 pt-1 text-sm">
                    <Link
                        to="/publications"
                        className="text-neutral-900 underline underline-offset-4 decoration-neutral-400 hover:decoration-neutral-900"
                    >
                        Read the publications
                    </Link>
                    <a
                        href="https://github.com/projectultra/PREML"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-neutral-600 hover:text-neutral-900 underline underline-offset-4 decoration-neutral-300 hover:decoration-neutral-900"
                    >
                        Source code on GitHub
                    </a>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
                {/* Why PREML */}
                <section className="lg:col-span-8 space-y-5">
                    <h2 className="text-xs font-medium text-neutral-500 border-b border-neutral-200 pb-2.5">
                        Why PREML
                    </h2>
                    <div className="space-y-4 text-base text-neutral-700 leading-relaxed max-w-2xl">
                        <p>
                            Large cosmological surveys observe far more galaxies than spectroscopy can feasibly follow up, making photometric redshift estimation essential. Classical template fitting respects known astrophysics through Spectral Energy Distribution (SED) models, but is slow to scale and sensitive to template mismatch. Purely data-driven neural networks are fast and accurate on well-sampled data, but can drift away from physically plausible spectra.
                        </p>
                        <p>
                            PREML brings both together in a physics-guided neural network that learns directly from galaxy cutouts and multi-band photometry while staying constrained by SED template priors. The goal is to keep inference fast enough for modern surveys while remaining interpretable, open, and reproducible.
                        </p>
                    </div>
                </section>

                {/* Affiliation & Links */}
                <aside className="lg:col-span-4 lg:border-l lg:border-neutral-200 lg:pl-10 space-y-6">
                    <h2 className="text-xs font-medium text-neutral-500 border-b border-neutral-200 pb-2.5">
                        Affiliation & contact
                    </h2>
                    <div className="space-y-1">
                        <h3 className="text-sm font-medium text-neutral-900">Don Bosco College of Engineering</h3>
                        <p className="text-sm text-neutral-600">Department of Computer Engineering</p>
                        <p className="text-xs text-neutral-500">Fatorda, Goa, India</p>
                    </div>
                    <div className="space-y-2.5 pt-4 border-t border-neutral-200 text-sm">
                        <a
                            href="mailto:jonasferrao21@gmail.com"
                            className="block text-neutral-700 hover:text-neutral-900 hover:underline underline-offset-4"
                        >
                            jonasferrao21@gmail.com
                        </a>
                        <a
                            href="https://github.com/projectultra/PREML"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block text-neutral-700 hover:text-neutral-900 hover:underline underline-offset-4"
                        >
                            GitHub repository
                        </a>
                        <a
                            href="https://zenodo.org/record/15426393"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block text-neutral-700 hover:text-neutral-900 hover:underline underline-offset-4"
                        >
                            Zenodo dataset
                        </a>
                        <a
                            href="https://link.springer.com/article/10.1007/s12036-026-10144-5"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block text-neutral-700 hover:text-neutral-900 hover:underline underline-offset-4"
                        >
                            Journal article (Springer)
                        </a>
                    </div>
                </aside>
            </div>

            {/* People */}
            <section className="grid grid-cols-1 md:grid-cols-12 gap-12 pt-4 border-t border-neutral-200">
                <div className="md:col-span-7 space-y-4">
                    <h2 className="text-xs font-medium text-neutral-500">Researchers</h2>
                    <ul className="divide-y divide-neutral-200 border-t border-neutral-200">
                        {researchers.map((person) => (
                            <li key={person.name} className="py-3 flex items-baseline justify-between gap-4 text-sm">
                                <span className="font-medium text-neutral-900">{person.name}</span>
                                <span className="text-xs text-neutral-500">{person.role}</span>
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="md:col-span-5 space-y-4">
                    <h2 className="text-xs font-medium text-neutral-500">Project guides</h2>
                    <ul className="divide-y divide-neutral-200 border-t border-neutral-200">
                        {guides.map((person) => (
                            <li key={person.name} className="py-3 flex items-baseline justify-between gap-4 text-sm">
                                <span className="font-medium text-neutral-900">{person.name}</span>
                                <span className="text-xs text-neutral-500">{person.role}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            {/* Acknowledgements */}
            <footer className="pt-6 border-t border-neutral-200 max-w-3xl space-y-1.5">
                <h2 className="text-xs font-medium text-neutral-500">Acknowledgements</h2>
                <p className="text-sm text-neutral-600 leading-relaxed">
                    This work makes use of publicly available survey data from the Hyper Suprime-Cam Subaru Strategic Program (HSC-SSP) and the Sloan Digital Sky Survey (SDSS).
                </p>
            </footer>
        </div>
    );
};

export default About;
