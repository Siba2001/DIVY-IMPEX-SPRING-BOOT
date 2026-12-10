import React, { useState } from 'react';
import PublicLayout from '../../layouts/PublicLayout';
import { Sparkles } from 'lucide-react';

const DiamondsPublic = () => {
  const [selectedCategory, setSelectedCategory] = useState('all');

  const cuts = [
    { title: 'Radiant', category: 'step', desc: 'Trimmed-corner rectangular or square brilliant cut engineered for intense fire and crisp symmetry.', img: '/images/shapes/radiant.jpg', carat: '1.00 - 5.00 ct', clarity: 'VVS2 - IF' },
    { title: 'Emerald', category: 'step', desc: 'Step-cut rectangular elegance showcasing high clarity, broad hall-of-mirrors facets, and clean geometric lines.', img: '/images/shapes/emerald.jpg', carat: '1.50 - 5.00 ct', clarity: 'VVS2 - VVS1' },
    { title: 'Long Radiant', category: 'step', desc: 'Elongated radiant silhouette with crushed-ice brilliance and maximized finger coverage.', img: '/images/shapes/long-radiant.jpg', carat: '1.20 - 4.80 ct', clarity: 'VS1 - VVS1' },
    { title: 'Hexagon', category: 'geometric', desc: 'Six-sided geometric fancy cut polished with balanced star facets and bold modern symmetry.', img: '/images/shapes/hexagon.jpg', carat: '0.80 - 3.50 ct', clarity: 'VS1 - VVS1' },
    { title: 'Lozenges', category: 'geometric', desc: 'Four-sided kite-like diamond geometry featuring sharp pointed tips and crisp internal light return.', img: '/images/shapes/lozenges.jpg', carat: '0.70 - 3.00 ct', clarity: 'VS1 - VVS2' },
    { title: 'Trapez', category: 'geometric', desc: 'Precision-angled trapezoid step cut ideal for architectural solitaires and matched side-stone pairs.', img: '/images/shapes/trapez.jpg', carat: '0.50 - 2.80 ct', clarity: 'VVS2 - VVS1' },
    { title: 'Cadillac', category: 'geometric', desc: 'Shield-inspired fancy step cut with beveled shoulders and striking Art-Deco facet architecture.', img: '/images/shapes/cadillac.jpg', carat: '0.80 - 3.20 ct', clarity: 'VS1 - VVS1' },
    { title: 'Half-Moon', category: 'geometric', desc: 'Curved semi-circular brilliant cut crafted for seamless side-stone pairing and luminous brilliance.', img: '/images/shapes/half-moon.jpg', carat: '0.50 - 2.50 ct', clarity: 'VS1 - VVS1' },
    { title: 'Princess', category: 'step', desc: 'Pyramidal square brilliant cut delivering razor-sharp corners and maximum edge-to-edge sparkle.', img: '/images/shapes/princess.jpg', carat: '0.90 - 4.20 ct', clarity: 'VS1 - VVS1' },
    { title: 'Pear', category: 'brilliant', desc: 'Classic teardrop silhouette combining round brilliance with an elegant tapered point.', img: '/images/shapes/pear.jpg', carat: '0.80 - 4.00 ct', clarity: 'VS1 - VVS1' },
    { title: 'Marquise', category: 'brilliant', desc: 'Elongated boat-shaped brilliant cut with pointed ends that accentuate carat presence.', img: '/images/shapes/marquise.jpg', carat: '0.80 - 3.50 ct', clarity: 'VS1 - VVS2' },
    { title: 'Oval', category: 'brilliant', desc: 'Smooth elliptical brilliant silhouette engineered for balanced proportions and minimal bow-tie.', img: '/images/shapes/oval.jpg', carat: '1.10 - 4.50 ct', clarity: 'VVS1 - IF' },
  ];

  const categories = [
    { id: 'all', label: `All Shapes (${cuts.length})` },
    { id: 'step', label: 'Step & Square Cuts' },
    { id: 'brilliant', label: 'Fancy Elongated' },
    { id: 'geometric', label: 'Geometric & Side Cuts' }
  ];

  const visibleCuts = selectedCategory === 'all'
    ? cuts
    : cuts.filter((c) => c.category === selectedCategory);

  return (
    <PublicLayout>
      <section className="bg-diamond-pattern text-white py-5">
        <div className="container py-4 text-center">
          <span className="badge bg-warning text-navy px-3 py-2 rounded-pill font-heading fw-bold mb-2">Showcase</span>
          <h1 className="display-4 font-heading fw-bold gold-gradient-text mb-3">Our Diamond Cut Portfolio</h1>
          <p className="lead text-slate-300 max-w-2xl mx-auto" style={{ color: '#CBD5E1' }}>
            Showcasing our master polishing capabilities across all major diamond shapes, proportions, and fancy cut geometries.
          </p>
        </div>
      </section>

      <section className="py-5 bg-light">
        <div className="container py-4">
          {/* Category Filter Pills */}
          <div className="d-flex flex-wrap justify-content-center gap-2 mb-4 pb-2">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`btn rounded-pill px-4 py-2 font-heading fw-bold ${
                  selectedCategory === cat.id
                    ? 'btn-navy text-white shadow-sm'
                    : 'btn-outline-secondary bg-white text-secondary'
                }`}
                style={{
                  backgroundColor: selectedCategory === cat.id ? '#0A192F' : '#FFFFFF',
                  borderColor: selectedCategory === cat.id ? '#0A192F' : '#CBD5E1',
                  fontSize: '0.85rem'
                }}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="row g-4">
            {visibleCuts.map((cut) => (
              <div key={cut.title} className="col-lg-4 col-md-6">
                <div className="diamond-showcase-card h-100 card-hover-box">
                  {/* Image area with shimmer light sweep and zoom */}
                  <div
                    className="position-relative shimmer-glow-wrap d-flex align-items-center justify-content-center p-2"
                    style={{ height: '260px', background: 'radial-gradient(circle at center, #081A42 0%, #020919 100%)' }}
                  >
                    <img src={cut.img} alt={cut.title} className="w-100 h-100 object-fit-contain zoom-img" />
                    <span className="badge premium-cut-badge position-absolute top-0 end-0 m-3 px-3 py-2 rounded-pill font-heading">
                      <Sparkles size={12} className="me-1 text-warning d-inline-block" /> {cut.title}
                    </span>
                  </div>
                  <div className="p-4">
                    <h5 className="font-heading fw-bold text-navy card-title-link mb-2" style={{ color: '#0A192F' }}>
                      {cut.title}
                    </h5>
                    <p className="text-secondary small mb-3">{cut.desc}</p>
                    <div className="d-flex justify-content-between align-items-center small text-muted border-top pt-3">
                      <span className="spec-chip"><strong>Carat:</strong> {cut.carat}</span>
                      <span className="spec-chip"><strong>Clarity:</strong> {cut.clarity}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default DiamondsPublic;
