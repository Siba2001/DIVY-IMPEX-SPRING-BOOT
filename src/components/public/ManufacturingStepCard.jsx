import React, { useRef, useEffect, useState } from 'react';

const ManufacturingStepCard = ({
  step,
  index,
  isActive,
  onActivate,
  onDeactivate
}) => {
  const videoRef = useRef(null);
  const [hasLoadedVideo, setHasLoadedVideo] = useState(false);
  const [isVideoReady, setIsVideoReady] = useState(false);

  const IconComp = step.icon;
  const numStr = String(index + 1).padStart(2, '0');

  useEffect(() => {
    if (isActive && !hasLoadedVideo) {
      setHasLoadedVideo(true);
    }
  }, [isActive, hasLoadedVideo]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;

    if (isActive) {
      vid.currentTime = 0;
      const playPromise = vid.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    } else {
      vid.pause();
      vid.currentTime = 0;
      setIsVideoReady(false);
    }
  }, [isActive, hasLoadedVideo]);

  const handleToggleTap = () => {
    if (isActive) {
      onDeactivate();
    } else {
      onActivate(index);
    }
  };

  return (
    <div
      className="col-md-6 col-lg-4 mfg-card-slot"
      onMouseEnter={() => onActivate(index)}
      onMouseLeave={onDeactivate}
    >
      <div
        className="process-step-card h-100 d-flex flex-column overflow-hidden p-0"
        onClick={handleToggleTap}
        style={{ cursor: 'pointer' }}
      >
        <div className="mfg-card-media">
          <img
            src={step.img}
            alt={step.title}
            className="mfg-card-img"
          />

          {hasLoadedVideo && step.video && (
            <video
              ref={videoRef}
              src={step.video}
              muted
              loop
              playsInline
              preload="none"
              onPlaying={() => setIsVideoReady(true)}
              className={`mfg-card-video ${isActive && isVideoReady ? 'is-visible' : ''}`}
            />
          )}

          <span
            className="badge position-absolute top-0 start-0 m-3 px-2.5 py-1.5 rounded-pill font-mono fw-bold"
            style={{
              backgroundColor: 'rgba(10, 25, 47, 0.88)',
              color: '#D4AF37',
              border: '1px solid rgba(212, 175, 55, 0.45)',
              zIndex: 3
            }}
          >
            STEP {numStr}
          </span>
        </div>

        <div className="p-4 flex-grow-1 d-flex flex-column">
          <div className="d-flex align-items-center justify-content-between mb-2">
            <div className="p-2.5 process-icon-box flex-shrink-0">
              <IconComp size={20} />
            </div>
            <span className="process-step-num h3 mb-0">{numStr}</span>
          </div>
          <h5 className="font-heading fw-bold text-navy mb-2" style={{ color: '#0A192F' }}>
            {step.title.replace(/^\d+\.\s*/, '')}
          </h5>
          <p className="text-secondary small mb-0 leading-relaxed">{step.desc}</p>
        </div>
      </div>
    </div>
  );
};

export default ManufacturingStepCard;
