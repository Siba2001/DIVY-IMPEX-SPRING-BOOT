import React from 'react';
import PublicLayout from '../../layouts/PublicLayout';
import { Shield, Award, Users, Gem, Building2, CheckCircle2 } from 'lucide-react';

const About = () => {
  const partners = [
    {
      name: 'KGK Diamond',
      code: 'KGK',
      subtitle: 'Global Diamond & Jewelry House',
      desc: 'Long-standing B2B manufacturing collaboration covering precision fancy-cut polishing, strict assortment matching, and timely bulk batch delivery.',
      tag: 'Fancy & Solitaire Polishing',
      icon: Building2
    },
    {
      name: "Jodhani Brother's",
      code: 'JB',
      subtitle: 'Fine Diamond Manufacturing & Export',
      desc: 'Dedicated contract processing for calibrated rough-to-polished parcels with full barcode traceability and dual-scale weight verification.',
      tag: 'Calibrated Batch Processing',
      icon: Building2
    },
    {
      name: 'Shah Manufacturers',
      code: 'SM',
      subtitle: 'Precision Diamond Crafting Partner',
      desc: 'Trusted workshop partnership focused on high-symmetry Emerald, Radiant, and Princess cuts engineered to exact optical proportions.',
      tag: 'Symmetry & Cut Precision',
      icon: Building2
    },
    {
      name: 'Ocean Diamonds',
      code: 'OC',
      subtitle: 'Fancy & Brilliant Cut Specialists',
      desc: 'Specialized polishing support for Pear, Marquise, Oval, and bespoke geometric fancy cuts with zero-error carat accountability.',
      tag: 'Bespoke Fancy Geometries',
      icon: Gem
    },
    {
      name: 'Shivam Exports',
      code: 'SE',
      subtitle: 'Diamond Export & Sourcing House',
      desc: 'Export-grade finishing and multi-stage QC inspection ensuring consistent VVS–IF clarity preservation and mirror-finish facet polish.',
      tag: 'Export-Grade Finishing',
      icon: Building2
    },
    {
      name: 'M. Vinod',
      code: 'MV',
      subtitle: 'Polished Diamond Trading Partner',
      desc: 'Reliable end-to-end job-work execution from rough parcel inward to verified polished batch return with transparent production reporting.',
      tag: 'End-to-End Job Work',
      icon: Building2
    }
  ];
  return (
    <PublicLayout>
      <section className="bg-diamond-pattern text-white py-5">
        <div className="container py-4 text-center">
          <span className="badge bg-warning text-navy px-3 py-2 rounded-pill font-heading fw-bold mb-2">Our Company</span>
          <h1 className="display-4 font-heading fw-bold gold-gradient-text mb-3">About DIVY IMPEX</h1>
          <p className="lead text-slate-300 max-w-2xl mx-auto" style={{ color: '#CBD5E1' }}>
            A premier diamond contract manufacturing enterprise uniting Surat's traditional polishing heritage with cutting-edge laser diamond planning.
          </p>
        </div>
      </section>

      <section className="py-5 bg-white">
        <div className="container py-4">
          <div className="row g-5 align-items-center">
            <div className="col-lg-6">
              <h2 className="font-heading fw-bold text-navy mb-3" style={{ color: '#0A192F' }}>
                Mastering the Art & Science of Diamond Manufacturing
              </h2>
              <p className="text-secondary leading-relaxed mb-4">
                Founded in the diamond capital of Surat under the leadership of Owner <strong>Chandrakant Vaghasiya</strong>, <strong>DIVY IMPEX</strong> has grown into a premier high-volume B2B contract manufacturer specializing as an <strong>"All Fancy Cut Manufacturer"</strong>.
              </p>
              <p className="text-secondary leading-relaxed mb-4">
                Operating out of Varachha Road, Surat, our facility manages every stage of diamond manufacturing, including physical inward parcel receiving, laser planning, blocking, girdling, fancy-cut polishing, automated weight verification, and secure barcode-based storage.
              </p>
              <div className="p-4 bg-light rounded-4 border border-start border-4 border-warning craft-feature-card">
                <h6 className="fw-bold text-navy mb-1">Our Core Objective</h6>
                <p className="text-secondary small mb-0">
                  To provide absolute precision for fancy cut diamonds, 100% digital weight transparency, and zero-error barcode tracking for our client companies.
                </p>
              </div>
            </div>

            <div className="col-lg-6">
              <div className="row g-3">
                <div className="col-6">
                  <div className="p-3 p-md-4 stat-card-box text-center shadow-sm">
                    <Award size={34} className="text-warning mb-2 stat-icon d-inline-block" />
                    <h3 className="font-heading fw-bold text-navy mb-1">25+</h3>
                    <span className="small text-muted fw-semibold">Years Excellence</span>
                  </div>
                </div>
                <div className="col-6">
                  <div className="p-3 p-md-4 stat-card-box text-center shadow-sm">
                    <Users size={34} className="text-warning mb-2 stat-icon d-inline-block" />
                    <h3 className="font-heading fw-bold text-navy mb-1">120+</h3>
                    <span className="small text-muted fw-semibold">Master Craftsmen</span>
                  </div>
                </div>
                <div className="col-6">
                  <div className="p-3 p-md-4 stat-card-box text-center shadow-sm">
                    <Gem size={34} className="text-warning mb-2 stat-icon d-inline-block" />
                    <h3 className="font-heading fw-bold text-navy mb-1">50K+</h3>
                    <span className="small text-muted fw-semibold">Carats Polished</span>
                  </div>
                </div>
                <div className="col-6">
                  <div className="p-3 p-md-4 stat-card-box text-center shadow-sm">
                    <Shield size={34} className="text-warning mb-2 stat-icon d-inline-block" />
                    <h3 className="font-heading fw-bold text-navy mb-1">100%</h3>
                    <span className="small text-muted fw-semibold">Barcode Accuracy</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trusted Clients & Industry Partners Section */}
      <section className="py-5 bg-light border-top">
        <div className="container py-4">
          <div className="text-center max-w-2xl mx-auto mb-5">
            <span className="badge bg-warning text-navy px-3 py-2 rounded-pill font-heading fw-bold mb-2">
              Trusted Partnerships
            </span>
            <h2 className="display-6 font-heading fw-bold text-navy mb-3" style={{ color: '#0A192F' }}>
              Our Esteemed Diamond Clients &amp; Partners
            </h2>
            <p className="text-secondary mb-0">
              DIVY IMPEX is proud to collaborate with leading diamond houses and exporters, delivering precision fancy-cut polishing, 100% digital carat transparency, and reliable turnaround.
            </p>
          </div>

          <div className="row g-4">
            {partners.map((partner) => {
              const PartnerIcon = partner.icon;
              return (
                <div key={partner.name} className="col-12 col-md-6 col-lg-4">
                  <div className="stat-card-box p-4 h-100 d-flex flex-column justify-content-between shadow-sm bg-white">
                    <div>
                      <div className="d-flex align-items-center gap-3 mb-3">
                        <div
                          className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0 stat-icon"
                          style={{
                            width: '52px',
                            height: '52px',
                            backgroundColor: '#0A192F',
                            border: '1px solid rgba(212, 175, 55, 0.45)'
                          }}
                        >
                          <PartnerIcon size={24} className="text-warning" />
                        </div>
                        <div className="min-w-0 flex-grow-1">
                          <div className="d-flex align-items-center justify-content-between gap-2">
                            <h5 className="font-heading fw-bold text-navy mb-0 text-truncate" style={{ color: '#0A192F' }}>
                              {partner.name}
                            </h5>
                            <CheckCircle2 size={16} className="text-warning flex-shrink-0" />
                          </div>
                          <small className="text-muted fw-semibold d-block">{partner.subtitle}</small>
                        </div>
                      </div>
                      <p className="text-secondary small mb-3" style={{ lineHeight: '1.65' }}>
                        {partner.desc}
                      </p>
                    </div>
                    <div className="pt-2 border-top d-flex align-items-center justify-content-between">
                      <span
                        className="badge rounded-pill px-2.5 py-1 fw-semibold"
                        style={{ backgroundColor: '#FEF9C3', color: '#854D0E', border: '1px solid #FDE047', fontSize: '0.72rem' }}
                      >
                        {partner.tag}
                      </span>
                      <span className="small fw-semibold text-navy opacity-75">Verified Partner</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Three Pillars of Trust */}
          <div className="row g-4 mt-4 pt-3">
            <div className="col-md-4">
              <div className="p-4 rounded-4 bg-white border shadow-xs h-100 craft-feature-card">
                <h6 className="font-heading fw-bold text-navy mb-2" style={{ color: '#0A192F' }}>
                  100% Barcode Traceability
                </h6>
                <p className="text-secondary small mb-0" style={{ lineHeight: '1.65' }}>
                  Every rough stone received from our partner companies is tagged with a unique digital barcode and tracked across artisan assignment, deposit, and final dispatch.
                </p>
              </div>
            </div>
            <div className="col-md-4">
              <div className="p-4 rounded-4 bg-white border shadow-xs h-100 craft-feature-card">
                <h6 className="font-heading fw-bold text-navy mb-2" style={{ color: '#0A192F' }}>
                  Dual-Scale Carat Accuracy
                </h6>
                <p className="text-secondary small mb-0" style={{ lineHeight: '1.65' }}>
                  Both rough inward weight and final polished carat weight are verified on calibrated scales, giving partners complete transparency on yield and batch loss.
                </p>
              </div>
            </div>
            <div className="col-md-4">
              <div className="p-4 rounded-4 bg-white border shadow-xs h-100 craft-feature-card">
                <h6 className="font-heading fw-bold text-navy mb-2" style={{ color: '#0A192F' }}>
                  All Fancy Cut Specialization
                </h6>
                <p className="text-secondary small mb-0" style={{ lineHeight: '1.65' }}>
                  Our Varachha Road, Surat facility crafts 12+ signature cuts including Radiant, Emerald, Long Radiant, Princess, Pear, Marquise, Oval, Hexagon, Cadillac, and Trapez.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default About;
