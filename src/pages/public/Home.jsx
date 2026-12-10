import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../layouts/PublicLayout';
import Diamond360Viewer from '../../components/common/Diamond360Viewer';
import FaqSection from '../../components/public/FaqSection';
import {
  Gem,
  CheckCircle,
  ArrowRight,
  Shield,
  Layers,
  Award,
  Leaf,
  Calendar,
  Sparkles,
  Zap,
  Activity,
  UserCheck,
  Crosshair,
  Disc
} from 'lucide-react';

const Home = () => {
  const bannerRef = useRef(null);
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          if (bannerRef.current) {
            const rect = bannerRef.current.getBoundingClientRect();
            const windowHeight = window.innerHeight;
            if (rect.top < windowHeight && rect.bottom > 0) {
              const offset = (windowHeight / 2 - (rect.top + rect.height / 2)) * 0.12;
              setScrollY(offset);
            }
          }
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const processSteps = [
    {
      num: '01',
      title: 'Rough Diamond Selection',
      desc: 'Careful inspection and grading of natural rough diamond crystals for clarity, color potential, and structural integrity.',
      icon: Gem
    },
    {
      num: '02',
      title: 'Marking & Planning',
      desc: 'High-precision 3D laser mapping and alignment to plan optimal cut geometry, inclusion avoidance, and maximum carat yield.',
      icon: Crosshair
    },
    {
      num: '03',
      title: 'Laser Cutting',
      desc: 'Computer-guided laser sawing cleanly parts the rough crystal along planned planes with micron-level accuracy.',
      icon: Zap
    },
    {
      num: '04',
      title: 'Shaping (Bruting)',
      desc: 'Precision bruting shapes the diamond girdle and establishes exact outer proportions for round and fancy cut silhouettes.',
      icon: Disc
    },
    {
      num: '05',
      title: 'Faceting',
      desc: 'Master artisans polish crown, pavilion, and table facets under magnification to unlock maximum fire and light return.',
      icon: Sparkles
    },
    {
      num: '06',
      title: 'From Rough to Brilliance',
      desc: 'Final dual-scale weight verification and quality inspection across all 12 signature shapes before batch delivery.',
      icon: Award
    }
  ];

  const sampleDiamonds = [
    { title: 'Round Brilliant Ideal Cut', carat: '1.20 - 3.50 ct', clarity: 'VVS1 - IF', color: 'D - F', img: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=600&q=80' },
    { title: 'Emerald Cut Master Spec', carat: '1.50 - 5.00 ct', clarity: 'VVS2 - VVS1', color: 'E - G', img: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=600&q=80' },
    { title: 'Princess & Cushion Polish', carat: '0.90 - 4.20 ct', clarity: 'VS1 - VVS1', color: 'D - E', img: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=600&q=80' }
  ];

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section
        className="py-5 py-lg-6 position-relative overflow-hidden"
        style={{
          minHeight: '88vh',
          display: 'flex',
          alignItems: 'center',
          backgroundColor: '#051429'
        }}
      >
        {/* Low-opacity gold dot pattern background matching reference image */}
        <div
          className="position-absolute top-0 start-0 w-100 h-100 pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(rgba(212, 175, 55, 0.22) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
            opacity: 0.25
          }}
        />

        <div className="container py-3 py-md-5 position-relative" style={{ zIndex: 2 }}>
          <div className="row align-items-center justify-content-between g-4 g-lg-5">
            {/* Left Hero Column */}
            <div className="col-12 col-lg-7 col-xl-7">
              {/* 1. Outlined Gold Badge (Responsive text-wrap for small mobile screens) */}
              <span
                className="badge px-3 py-2 rounded-pill font-heading fw-bold mb-3 d-inline-flex align-items-center shadow-sm text-wrap text-start"
                style={{
                  backgroundColor: 'rgba(212, 175, 55, 0.08)',
                  border: '1px solid rgba(212, 175, 55, 0.45)',
                  color: '#FDE68A',
                  backdropFilter: 'blur(8px)',
                  letterSpacing: '0.04em',
                  fontSize: 'clamp(0.68rem, 2.5vw, 0.78rem)',
                  lineHeight: '1.4',
                  maxWidth: '100%'
                }}
              >
                <Sparkles size={13} className="me-1.5 text-warning flex-shrink-0" /> WORLD-CLASS CONTRACT MANUFACTURING
              </span>

              {/* 2. Fluid Editorial Gold Headline */}
              <h1
                className="display-4 display-md-3 font-heading fw-extrabold mb-3 mb-md-3.5 lh-tight"
                style={{
                  color: '#D4AF37',
                  textShadow: '0 0 30px rgba(212, 175, 55, 0.15)',
                  letterSpacing: '-0.02em',
                  fontSize: 'clamp(1.65rem, 5.5vw, 3.2rem)'
                }}
              >
                Crafting Excellence, One<br className="d-none d-sm-inline" /> Diamond at a Time
              </h1>

              {/* 3. Supporting Paragraph */}
              <p
                className="fs-6 fs-md-4 mb-4 mb-md-5 leading-relaxed"
                style={{
                  color: '#E2E8F0',
                  maxWidth: '680px',
                  fontWeight: 400,
                  opacity: 0.95,
                  fontSize: 'clamp(0.92rem, 3.2vw, 1.25rem)'
                }}
              >
                Precision, master craftsmanship and next-generation laser technology come together to transform every rough diamond parcel into a masterpiece of brilliance.
              </p>

              {/* 4. Two CTA Buttons */}
              <div className="d-flex flex-column flex-sm-row gap-3 gap-sm-3 mb-4 mb-md-5">
                <Link
                  to="/diamonds"
                  className="btn btn-gold btn-lg rounded-pill px-4 px-md-5 py-2.5 py-md-3 font-heading fw-bold d-inline-flex align-items-center justify-content-center"
                  style={{
                    boxShadow: '0 10px 25px -5px rgba(212, 175, 55, 0.4)'
                  }}
                >
                  Explore Our Diamonds <ArrowRight size={18} className="ms-2" />
                </Link>
                <Link
                  to="/manufacturing"
                  className="btn btn-lg rounded-pill px-4 px-md-5 py-2.5 py-md-3 font-heading fw-semibold text-center"
                  style={{
                    background: 'rgba(255, 255, 255, 0.04)',
                    border: '1px solid rgba(212, 175, 55, 0.45)',
                    color: '#F8FAFC',
                    backdropFilter: 'blur(8px)',
                    transition: 'all 0.3s ease'
                  }}
                >
                  Discover Our Process
                </Link>
              </div>

              {/* 5. Thin Horizontal Divider & 6. Responsive Statistics Feature Blocks */}
              <div
                className="pt-3.5 pt-md-4 border-top border-secondary border-opacity-25"
                style={{ maxWidth: '680px' }}
              >
                <div className="row g-2 g-sm-3">
                  <div className="col-4">
                    <div className="pe-1 pe-sm-2">
                      <h3 className="font-heading fw-extrabold mb-1" style={{ color: '#D4AF37', fontSize: 'clamp(1.2rem, 4.5vw, 1.8rem)' }}>
                        50,000+
                      </h3>
                      <small className="d-block text-truncate fw-medium" style={{ color: '#CBD5E1', fontSize: 'clamp(0.68rem, 2.4vw, 0.85rem)' }}>
                        Diamonds Processed
                      </small>
                    </div>
                  </div>
                  <div className="col-4 border-start border-secondary border-opacity-25 ps-2 ps-sm-3">
                    <div className="pe-1 pe-sm-2">
                      <h3 className="font-heading fw-extrabold mb-1" style={{ color: '#D4AF37', fontSize: 'clamp(1.2rem, 4.5vw, 1.8rem)' }}>
                        99.9%
                      </h3>
                      <small className="d-block text-truncate fw-medium" style={{ color: '#CBD5E1', fontSize: 'clamp(0.68rem, 2.4vw, 0.85rem)' }}>
                        Weight Precision
                      </small>
                    </div>
                  </div>
                  <div className="col-4 border-start border-secondary border-opacity-25 ps-2 ps-sm-3">
                    <div>
                      <h3 className="font-heading fw-extrabold mb-1" style={{ color: '#D4AF37', fontSize: 'clamp(1.2rem, 4.5vw, 1.8rem)' }}>
                        25+ Yrs
                      </h3>
                      <small className="d-block text-truncate fw-medium" style={{ color: '#CBD5E1', fontSize: 'clamp(0.68rem, 2.4vw, 0.85rem)' }}>
                        Industry Legacy
                      </small>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Hero Column (Frameless 360 Real Diamond Visual) */}
            <div className="col-12 col-lg-5 col-xl-5 mt-4 mt-lg-0 d-flex justify-content-center justify-content-lg-end align-items-center">
              <Diamond360Viewer size={340} />
            </div>
          </div>
        </div>
      </section>

      {/* Craftsmanship Banner Showcase Section */}
      <section ref={bannerRef} className="py-0 bg-navy overflow-hidden">
        <div className="container-fluid p-0">
          <div className="position-relative overflow-hidden" style={{ maxHeight: '480px', minHeight: '260px' }}>
            <img
              src="/images/diamond_craftsman_banner.jpg"
              alt="Heartful Diamonds - The Heart of Every Diamond"
              className="w-100 object-fit-cover"
              style={{
                maxHeight: '520px',
                minHeight: '280px',
                objectPosition: 'center',
                transform: `translateY(${scrollY}px) scale(1.05)`,
                transition: 'transform 0.12s ease-out',
                willChange: 'transform'
              }}
            />
            <div className="position-absolute bottom-0 start-0 w-100 p-3 p-md-4" style={{ background: 'linear-gradient(to top, rgba(10, 25, 47, 0.95) 0%, rgba(10, 25, 47, 0.65) 65%, transparent 100%)' }}>
              <div className="container">
                <span className="badge bg-navy border border-warning text-warning px-3 py-1.5 rounded-pill font-heading fw-semibold mb-2 small" style={{ backgroundColor: 'rgba(10, 25, 47, 0.9)' }}>
                  Master Craftsmanship
                </span>
                <h3 className="fs-4 fs-md-3 font-heading fw-bold gold-gradient-text mb-1">
                  Heartful Diamonds: The Heart of Every Diamond
                </h3>
                <p className="small mb-0 text-slate-300" style={{ color: '#E2E8F0' }}>
                  DIVY IMPEX • Surat Facility
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section className="py-4 py-md-5 bg-white">
        <div className="container py-2 py-md-4">
          <div className="row align-items-center g-4 g-lg-5">
            <div className="col-12 col-lg-6">
              <span className="text-uppercase tracking-wider font-heading fw-bold text-warning small d-block mb-2">About Our Craft</span>
              <h2 className="display-6 font-heading fw-bold text-navy mb-3 mb-md-4" style={{ color: '#0A192F' }}>
                Precision in Every Cut. Brilliance in Every Diamond.
              </h2>
              <p className="text-secondary mb-3 mb-md-4 leading-relaxed">
                DIVY IMPEX stands as a cornerstone of diamond contract manufacturing in India. We combine generations of diamond expertise with advanced manufacturing technology to deliver exceptional quality, consistency, and precision for global B2B diamond partners.
              </p>
              <p className="text-secondary mb-4 leading-relaxed d-none d-sm-block">
                Our facility is equipped with 5-axis laser planning systems, Syntek auto-blocking tables, and custom digital weight verification scale consoles.
              </p>

              <div className="row g-3 mb-4">
                <div className="col-12 col-sm-6">
                  <div className="d-flex align-items-center p-3 craft-feature-card bg-light h-100">
                    <Shield className="text-warning me-3 flex-shrink-0 feature-icon" size={24} />
                    <div>
                      <h6 className="fw-bold mb-0 text-navy">100% Barcode Verified</h6>
                      <small className="text-muted">Zero mismatch tolerance</small>
                    </div>
                  </div>
                </div>
                <div className="col-12 col-sm-6">
                  <div className="d-flex align-items-center p-3 craft-feature-card bg-light h-100">
                    <Zap className="text-warning me-3 flex-shrink-0 feature-icon" size={24} />
                    <div>
                      <h6 className="fw-bold mb-0 text-navy">Rapid Turnaround</h6>
                      <small className="text-muted">Streamlined worker workflow</small>
                    </div>
                  </div>
                </div>
              </div>

              <Link to="/about" className="btn btn-navy rounded-pill px-4 py-2 font-heading">
                Learn More About Us
              </Link>
            </div>

            <div className="col-12 col-lg-6 mt-4 mt-lg-0">
              <div className="row g-2 g-md-3">
                <div className="col-6 craft-collage-col-1">
                  {/* Box 1: Image with shimmer light sweep and zoom */}
                  <div className="craft-card-box shimmer-glow-wrap mb-2 mb-md-3 shadow-sm" style={{ height: '175px' }}>
                    <img
                      src="https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=600&q=80"
                      alt="Diamond Artisan"
                      className="img-fluid w-100 h-100 object-fit-cover zoom-img"
                    />
                  </div>
                  {/* Box 2: Navy 100+ Master Polishers Metric Card */}
                  <div className="craft-card-box navy-box text-white p-3 p-md-4 shadow-sm" style={{ backgroundColor: '#0A192F', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <h4 className="font-heading fw-bold mb-1" style={{ color: '#D4AF37' }}>100+</h4>
                    <span className="small text-slate-300">Master Polishers & Technicians</span>
                  </div>
                </div>

                <div className="col-6 pt-3 pt-md-4 craft-collage-col-2">
                  {/* Box 3: White 0.001 ct Metric Card */}
                  <div className="craft-card-box light-box bg-light border p-3 p-md-4 mb-2 mb-md-3 shadow-sm">
                    <h4 className="font-heading fw-bold text-navy mb-1" style={{ color: '#0A192F' }}>0.001 ct</h4>
                    <span className="small text-muted">Carat Scale Precision</span>
                  </div>
                  {/* Box 4: Image with shimmer light sweep and zoom */}
                  <div className="craft-card-box shimmer-glow-wrap shadow-sm" style={{ height: '175px' }}>
                    <img
                      src="https://images.unsplash.com/photo-1600003014755-ba31aa59c4b6?auto=format&fit=crop&w=600&q=80"
                      alt="Diamond Polishing"
                      className="img-fluid w-100 h-100 object-fit-cover zoom-img"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Manufacturing Process Section */}
      <section className="py-4 py-md-5 bg-light border-top border-bottom">
        <div className="container py-2 py-md-4">
          <div className="text-center max-w-2xl mx-auto mb-4 mb-md-5">
            <span className="text-uppercase tracking-wider font-heading fw-bold text-warning small d-block mb-2">Our Workflow</span>
            <h2 className="display-6 font-heading fw-bold text-navy" style={{ color: '#0A192F' }}>
              6-Step Manufacturing Process
            </h2>
            <p className="text-secondary small fs-md-6 mb-0">
              Every diamond entrusted to DIVY IMPEX undergoes strict digital tracking from physical inward receipt to final deposit verification.
            </p>
          </div>

          <div className="row g-3 g-md-4">
            {processSteps.map((step) => {
              const IconComp = step.icon;
              return (
                <div key={step.num} className="col-12 col-sm-6 col-lg-4">
                  <div className="process-step-card h-100">
                    <div className="d-flex align-items-center justify-content-between mb-3">
                      <div className="p-3 process-icon-box flex-shrink-0">
                        <IconComp size={24} />
                      </div>
                      <span className="process-step-num display-6">{step.num}</span>
                    </div>
                    <h5 className="font-heading fw-bold text-navy mb-2" style={{ color: '#0A192F' }}>{step.title}</h5>
                    <p className="text-secondary small mb-0 leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="text-center mt-4 mt-md-5">
            <Link to="/manufacturing" className="btn btn-gold rounded-pill px-4 px-md-5 py-2.5 py-md-3 font-heading fw-bold shadow-sm">
              Explore Full Technical Process
            </Link>
          </div>
        </div>
      </section>

      {/* Diamonds Section */}
      <section className="py-4 py-md-5 bg-white">
        <div className="container py-2 py-md-4">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end mb-4 mb-md-5">
            <div>
              <span className="text-uppercase tracking-wider font-heading fw-bold text-warning small d-block mb-2">Diamond Portfolio</span>
              <h2 className="display-6 font-heading fw-bold text-navy mb-0" style={{ color: '#0A192F' }}>
                Masterpieces of Precision Cut
              </h2>
            </div>
            <Link to="/diamonds" className="btn btn-outline-navy rounded-pill px-4 mt-3 mt-md-0 font-heading align-self-start align-self-md-auto">
              View All Showcase Cuts <ArrowRight size={16} className="ms-1" />
            </Link>
          </div>

          <div className="row g-3 g-md-4">
            {sampleDiamonds.map((d, i) => (
              <div key={i} className="col-12 col-sm-6 col-lg-4">
                <div className="diamond-showcase-card h-100 card-hover-box">
                  {/* Image area with shimmer light sweep and zoom */}
                  <div className="position-relative shimmer-glow-wrap" style={{ height: '230px' }}>
                    <img src={d.img} alt={d.title} className="w-100 h-100 object-fit-cover zoom-img" />
                    <span className="badge premium-cut-badge position-absolute top-0 end-0 m-3 px-3 py-2 rounded-pill font-heading">
                      <Sparkles size={12} className="me-1 text-warning d-inline-block" /> Premium Cut
                    </span>
                  </div>
                  <div className="p-3 p-md-4">
                    <h5 className="font-heading fw-bold text-navy card-title-link mb-3" style={{ color: '#0A192F' }}>
                      {d.title}
                    </h5>
                    <div className="row g-2 small text-muted border-top pt-3">
                      <div className="col-6 spec-chip"><strong>Carat Weight:</strong> {d.carat}</div>
                      <div className="col-6 spec-chip"><strong>Clarity Range:</strong> {d.clarity}</div>
                      <div className="col-6 spec-chip"><strong>Color Grade:</strong> {d.color}</div>
                      <div className="col-6 spec-chip"><strong>Symmetry:</strong> Excellent</div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trusted Diamond Partners Strip */}
      <section className="py-4 py-md-5 bg-light border-top">
        <div className="container py-2">
          <div className="text-center mb-4">
            <span className="text-uppercase tracking-wider font-heading fw-bold text-warning small d-block mb-1">
              Trusted B2B Network
            </span>
            <h3 className="font-heading fw-bold text-navy mb-1" style={{ color: '#0A192F' }}>
              Trusted by Leading Diamond Houses
            </h3>
            <p className="text-secondary small mb-0">
              Delivering precision fancy-cut polishing and digital carat transparency for India&apos;s premier diamond companies.
            </p>
          </div>
          <div className="row g-3 justify-content-center">
            {[
              { name: 'KGK Diamond', tag: 'Global House' },
              { name: "Jodhani Brother's", tag: 'Export & Mfg' },
              { name: 'Shah Manufacturers', tag: 'Precision Cuts' },
              { name: 'Ocean Diamonds', tag: 'Fancy Specialists' },
              { name: 'Shivam Exports', tag: 'Export Quality' },
              { name: 'M. Vinod', tag: 'Trading Partner' }
            ].map((p) => (
              <div key={p.name} className="col-6 col-md-4 col-lg-2">
                <div className="p-3 rounded-4 bg-white border text-center h-100 shadow-xs d-flex flex-column justify-content-center">
                  <div className="font-heading fw-bold text-navy small mb-1" style={{ color: '#0A192F' }}>
                    {p.name}
                  </div>
                  <span
                    className="badge rounded-pill mx-auto"
                    style={{ backgroundColor: '#FEF9C3', color: '#854D0E', border: '1px solid #FDE047', fontSize: '0.68rem' }}
                  >
                    {p.tag}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Preview Section */}
      <section className="py-4 py-md-5 bg-white border-top">
        <div className="container py-2 py-md-4">
          <div className="row g-4 align-items-center">
            <div className="col-12 col-lg-5">
              <span className="text-uppercase tracking-wider font-heading fw-bold text-warning small d-block mb-2">Connect With Us</span>
              <h2 className="display-6 font-heading fw-bold text-navy mb-3 mb-md-4" style={{ color: '#0A192F' }}>
                Contract Manufacturing Inquiries
              </h2>
              <p className="text-secondary mb-4 fs-6">
                We accept offline B2B contract polishing orders from established diamond merchants and rough importers. Contact our Surat headquarters directly for corporate onboarding.
              </p>
              <div className="d-flex flex-wrap gap-3">
                <a href="tel:+919879452045" className="btn btn-gold btn-lg rounded-pill px-4 py-3 font-heading fw-bold d-inline-flex align-items-center shadow-sm">
                  Call +91 98794 52045
                </a>
              </div>
            </div>

            <div className="col-12 col-lg-7">
              <div className="card border-0 p-4 p-md-5 shadow-lg rounded-4 position-relative overflow-hidden" style={{ background: 'linear-gradient(145deg, #0A192F 0%, #112240 100%)', border: '1px solid rgba(212, 175, 55, 0.35)' }}>
                <div className="d-flex align-items-center justify-content-between mb-4 pb-3 border-bottom border-secondary border-opacity-25">
                  <div>
                    <span className="badge bg-warning text-navy font-heading fw-bold px-3 py-1.5 rounded-pill mb-1">Surat Headquarters</span>
                    <h4 className="font-heading fw-bold gold-gradient-text mb-0">DIVY IMPEX</h4>
                  </div>
                </div>

                <div className="row g-4">
                  <div className="col-12 col-md-6">
                    <div className="hq-detail-box h-100">
                      <small className="text-warning font-heading fw-bold d-block text-uppercase mb-1" style={{ letterSpacing: '0.05em' }}>Company Owner</small>
                      <h5 className="fw-bold mb-1" style={{ color: '#F5D466' }}>Chandrakant Vaghasiya</h5>
                      <span className="small" style={{ color: '#CBD5E1' }}>Proprietor & Production Head</span>
                    </div>
                  </div>

                  <div className="col-12 col-md-6">
                    <div className="hq-detail-box h-100">
                      <small className="text-warning font-heading fw-bold d-block text-uppercase mb-1" style={{ letterSpacing: '0.05em' }}>Direct Phone & Support</small>
                      <h5 className="fw-bold mb-1"><a href="tel:+919879452045" className="text-warning text-decoration-none fw-bold">+91 98794 52045</a></h5>
                      <span className="small" style={{ color: '#CBD5E1' }}>Mon - Sat: 09:00 AM - 07:00 PM</span>
                    </div>
                  </div>

                  <div className="col-12">
                    <div className="hq-detail-box">
                      <small className="text-warning font-heading fw-bold d-block text-uppercase mb-1" style={{ letterSpacing: '0.05em' }}>Works Address</small>
                      <p className="mb-0 small leading-relaxed" style={{ color: '#E2E8F0' }}>
                        FP - 75, 3rd Floor, Room No.-8, G. K. Chambers, Kohinoor Society, Varachha Road, Surat - 395006, Gujarat, India
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <FaqSection bgClass="bg-light" />
    </PublicLayout>
  );
};

export default Home;
