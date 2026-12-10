import React, { useState, useRef } from 'react';
import PublicLayout from '../../layouts/PublicLayout';
import ManufacturingStepCard from '../../components/public/ManufacturingStepCard';
import {
  Gem,
  Crosshair,
  Zap,
  Disc,
  Sparkles,
  Award,
  Settings,
  Box,
  ChevronRight,
  Play
} from 'lucide-react';

const Manufacturing = () => {
  const steps = [
    {
      title: '1. Rough Diamond Selection',
      desc: 'Careful inspection and grading of natural rough diamond crystals for clarity, color potential, and structural integrity.',
      icon: Gem,
      img: '/images/manufacturing/step-1-rough-selection.jpg',
      video: '/videos/steps/step-1.mp4'
    },
    {
      title: '2. Marking & Planning',
      desc: 'High-precision 3D laser mapping and alignment to plan optimal cut geometry, inclusion avoidance, and maximum carat yield.',
      icon: Crosshair,
      img: '/images/manufacturing/step-2-marking-planning.jpg',
      video: '/videos/steps/step-2.mp4'
    },
    {
      title: '3. Laser Cutting',
      desc: 'Computer-guided laser sawing cleanly parts the rough crystal along planned planes with micron-level accuracy.',
      icon: Zap,
      img: '/images/manufacturing/step-3-laser-cutting.jpg',
      video: '/videos/steps/step-3.mp4'
    },
    {
      title: '4. Shaping (Bruting)',
      desc: 'Precision bruting shapes the diamond girdle and establishes exact outer proportions for round and fancy cut silhouettes.',
      icon: Disc,
      img: '/images/manufacturing/step-4-shaping-bruting.jpg',
      video: '/videos/steps/step-4.mp4'
    },
    {
      title: '5. Faceting',
      desc: 'Master artisans polish crown, pavilion, and table facets under magnification to unlock maximum fire and light return.',
      icon: Sparkles,
      img: '/images/manufacturing/step-5-faceting.jpg',
      video: '/videos/steps/step-5.mp4'
    },
    {
      title: '6. From Rough to Brilliance',
      desc: 'Final dual-scale weight verification and quality inspection across all 12 signature shapes before batch delivery.',
      icon: Award,
      img: '/images/manufacturing/step-6-brilliance.jpg',
      video: '/videos/steps/step-6.mp4'
    },
  ];

  const videoRef = useRef(null);
  const [isVideoPaused, setIsVideoPaused] = useState(false);
  const [activeCardIdx, setActiveCardIdx] = useState(null);

  const walkthroughStages = [
    { label: 'Selection', icon: Gem, seekSec: 0 },
    { label: 'Marking', icon: Crosshair, seekSec: 1 },
    { label: 'Cutting', icon: Zap, seekSec: 2 },
    { label: 'Shaping', icon: Box, seekSec: 3 },
    { label: 'Faceting', icon: Sparkles, seekSec: 4 },
  ];

  const handlePlayClick = () => {
    if (!videoRef.current) return;
    videoRef.current.play().catch(() => {});
  };

  const handleStageClick = (seekSec) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = seekSec;
    videoRef.current.play().catch(() => {});
  };

  return (
    <PublicLayout>
      <section className="bg-diamond-pattern text-white py-5">
        <div className="container py-4 text-center">
          <span className="badge bg-warning text-navy px-3 py-2 rounded-pill font-heading fw-bold mb-2">Technical Workflow</span>
          <h1 className="display-4 font-heading fw-bold gold-gradient-text mb-3">Diamond Manufacturing</h1>
          <p className="lead text-slate-300 max-w-2xl mx-auto" style={{ color: '#CBD5E1' }}>
            From Rough to Brilliance — a transparent 6-stage production line engineered for precision cut symmetry, exact weight tracking, and master craftsmanship.
          </p>
        </div>
      </section>

      <section className="py-5 bg-white">
        <div className="container py-4">
          <div className="row g-4">
            {steps.map((step, idx) => (
              <ManufacturingStepCard
                key={idx}
                step={step}
                index={idx}
                isActive={activeCardIdx === idx}
                onActivate={setActiveCardIdx}
                onDeactivate={() => setActiveCardIdx(null)}
              />
            ))}
          </div>

          {/* Process Walkthrough Section */}
          <div className="mt-5 pt-3">
            <div className="walkthrough-shell">
              <div className="row g-0 align-items-stretch">
                {/* Left Content (~45%) */}
                <div className="col-lg-5 walkthrough-left p-4 p-md-5 text-white d-flex flex-column justify-content-center">
                  {/* Curved Gold Divider (Desktop) */}
                  <svg
                    className="d-none d-lg-block position-absolute top-0 bottom-0"
                    style={{ right: '-42px', width: '44px', height: '100%', zIndex: 3, pointerEvents: 'none' }}
                    viewBox="0 0 44 360"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="walkthroughGoldCurve" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#FDE047" />
                        <stop offset="50%" stopColor="#D4AF37" />
                        <stop offset="100%" stopColor="#B45309" />
                      </linearGradient>
                    </defs>
                    <path d="M0,0 C16,55 42,135 42,180 C42,225 16,305 0,360 L0,0 Z" fill="url(#walkthroughGoldCurve)" />
                    <path d="M0,0 C10,55 30,135 30,180 C30,225 10,305 0,360 L0,0 Z" fill="#0D2040" />
                  </svg>

                  <div className="mb-3">
                    <span className="walkthrough-badge font-heading">
                      <Settings size={14} style={{ color: '#FACC15' }} />
                      <span>Process Walkthrough</span>
                    </span>
                  </div>

                  <h3 className="font-heading fw-bold text-white mb-3" style={{ fontSize: 'clamp(1.55rem, 2.5vw, 2.05rem)', lineHeight: 1.2 }}>
                    From Rough to{' '}
                    <span className="position-relative d-inline-block" style={{ color: '#FACC15' }}>
                      Brilliance
                      <svg
                        className="position-absolute start-0 w-100"
                        style={{ bottom: '-6px', height: '8px', pointerEvents: 'none' }}
                        viewBox="0 0 120 10"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                      >
                        <path d="M2,7 Q60,1 118,6" stroke="#FACC15" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                      </svg>
                    </span>
                  </h3>

                  <p className="small mb-4" style={{ color: '#CBD5E1', lineHeight: '1.68', maxWidth: '460px' }}>
                    Watch our end-to-end diamond transformation workflow: Rough Diamond Selection, Marking &amp; Planning, Laser Cutting, Shaping (Bruting), and precision Faceting into 12 signature diamond cuts.
                  </p>

                  {/* 5 Connected Manufacturing Process Icon Cards */}
                  <div className="walkthrough-steps-row">
                    {walkthroughStages.map((stage, idx) => {
                      const StageIcon = stage.icon;
                      return (
                        <React.Fragment key={stage.label}>
                          <button
                            type="button"
                            className="walkthrough-step-box"
                            onClick={() => handleStageClick(stage.seekSec)}
                            title={`Jump to ${stage.label}`}
                          >
                            <div className="d-flex justify-content-center mb-1">
                              <StageIcon size={20} style={{ color: '#FACC15' }} />
                            </div>
                            <div className="fw-semibold text-truncate" style={{ fontSize: '0.7rem', color: '#F1F5F9' }}>
                              {stage.label}
                            </div>
                          </button>
                          {idx < walkthroughStages.length - 1 && (
                            <ChevronRight size={14} className="walkthrough-step-arrow" />
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>

                {/* Right Video (~55%) */}
                <div className="col-lg-7 walkthrough-right">
                  <div className="walkthrough-video-wrap">
                    <video
                      ref={videoRef}
                      src="/videos/diamond-manufacturing.mp4"
                      poster="/images/manufacturing/step-2-marking-planning.jpg"
                      controls
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload="auto"
                      onPlay={() => setIsVideoPaused(false)}
                      onPause={() => setIsVideoPaused(true)}
                      onEnded={() => setIsVideoPaused(true)}
                      className="walkthrough-video-el"
                    />
                    {isVideoPaused && (
                      <button
                        type="button"
                        className="walkthrough-play-overlay"
                        onClick={handlePlayClick}
                        aria-label="Play manufacturing process video"
                      >
                        <span className="walkthrough-play-circle">
                          <Play size={28} fill="#FFFFFF" style={{ marginLeft: '3px' }} />
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default Manufacturing;
