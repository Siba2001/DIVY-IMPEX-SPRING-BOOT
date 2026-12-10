import React, { useState } from 'react';
import { HelpCircle, Plus, Minus, ChevronDown } from 'lucide-react';

export const HOME_FAQS = [
  {
    question: 'What diamond shapes and cuts does DIVY IMPEX specialize in?',
    answer:
      'As an "All Fancy Cut Manufacturer", we polish 12+ signature diamond shapes including Radiant, Emerald, Long Radiant, Princess, Pear, Marquise, Oval, Hexagon, Lozenges, Trapez, Cadillac, and Half-Moon, alongside classic Round Brilliant cuts.'
  },
  {
    question: 'How do you ensure carat weight transparency and parcel security?',
    answer:
      'Every rough diamond received at our Surat facility is tagged with a unique digital barcode and weighed on calibrated scales. Both rough inward weight and final polished carat weight are recorded through our dual-scale verification workflow.'
  },
  {
    question: 'What are the main stages in your diamond manufacturing workflow?',
    answer:
      'Our workshop follows a 6-stage precision pipeline: Rough Diamond Selection, Marking & Planning, Laser Cutting, Shaping (Bruting), Faceting, and final From Rough to Brilliance quality verification.'
  },
  {
    question: 'Which diamond companies and exporters work with DIVY IMPEX?',
    answer:
      'We serve established B2B diamond houses and manufacturers including KGK Diamond, Jodhani Brother\'s, Shah Manufacturers, Ocean Diamonds, Shivam Exports, and M. Vinod.'
  },
  {
    question: 'How do you maintain symmetry and clarity across fancy-cut lots?',
    answer:
      'Each parcel is assigned to specialized master artisans by department, inspected under high magnification, and verified against initial cut specifications before batch completion.'
  }
];

export const CONTACT_FAQS = [
  {
    question: 'How can a diamond company start B2B contract manufacturing with DIVY IMPEX?',
    answer:
      'Call +91 98794 52045 or visit our Varachha Road, Surat headquarters to discuss your rough parcel specifications, target fancy cuts, and pricing structure for corporate onboarding.'
  },
  {
    question: 'What is the typical turnaround time for polished diamond batches?',
    answer:
      'Turnaround depends on parcel volume, carat weight, and cut complexity. Standard batches follow a committed delivery schedule, and urgent export orders are prioritized.'
  },
  {
    question: 'How are rough parcels received and finished diamonds returned?',
    answer:
      'Rough diamonds are received physically with barcode tagging and inward weight logging, and completed batches are returned with detailed delivery challans showing original and polished carat weights.'
  },
  {
    question: 'Can we check live status updates for our submitted diamond lots?',
    answer:
      'Yes. Authorized client partners can review stage-by-stage progress across received, assigned, in-progress, deposited, QC-verified, and dispatched challan records.'
  },
  {
    question: 'What are your working hours and workshop address in Surat?',
    answer:
      'We operate Monday to Saturday from 09:00 AM to 07:00 PM (IST) at FP - 75, 3rd Floor, Room No.-8, G. K. Chambers, Kohinoor Society, Varachha Road, Surat - 395006, Gujarat, India.'
  }
];

const FaqSection = ({
  bgClass = 'bg-light',
  badgeText = 'Frequently Asked Questions',
  title = 'Common Questions About Our Process',
  subtitle = 'Clear answers regarding our fancy-cut capabilities, barcode security, weight verification, and B2B manufacturing workflow.',
  items = HOME_FAQS,
  iconType = 'plus' // 'plus' | 'arrow'
}) => {
  const [openIdx, setOpenIdx] = useState(0);

  const toggleItem = (idx) => {
    setOpenIdx((prev) => (prev === idx ? -1 : idx));
  };

  return (
    <section className={`py-5 ${bgClass} border-top`}>
      <div className="container py-3 py-md-4">
        <div className="text-center max-w-2xl mx-auto mb-4 mb-md-5">
          <span className="badge bg-warning text-navy px-3 py-2 rounded-pill font-heading fw-bold mb-2 d-inline-flex align-items-center gap-1.5">
            <HelpCircle size={14} /> {badgeText}
          </span>
          <h2 className="display-6 font-heading fw-bold text-navy mb-2" style={{ color: '#0A192F' }}>
            {title}
          </h2>
          <p className="text-secondary small fs-md-6 mb-0">
            {subtitle}
          </p>
        </div>

        <div className="mx-auto" style={{ maxWidth: '880px' }}>
          <div className="d-flex flex-column gap-3">
            {items.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div
                  key={item.question}
                  className="card border rounded-4 overflow-hidden shadow-xs"
                  style={{
                    borderColor: isOpen ? 'rgba(212, 175, 55, 0.65)' : '#E2E8F0',
                    backgroundColor: '#FFFFFF',
                    transition: 'border-color 0.25s ease, box-shadow 0.25s ease'
                  }}
                >
                  <button
                    type="button"
                    className="w-100 text-start border-0 bg-transparent p-3 p-md-4 d-flex align-items-center justify-content-between gap-3"
                    onClick={() => toggleItem(idx)}
                    aria-expanded={isOpen}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="d-flex align-items-center gap-3 min-w-0">
                      <span
                        className="badge font-mono fw-bold rounded-pill px-2.5 py-1.5 flex-shrink-0"
                        style={{
                          backgroundColor: isOpen ? '#0A192F' : '#F1F5F9',
                          color: isOpen ? '#FACC15' : '#475569',
                          border: isOpen ? '1px solid #D4AF37' : '1px solid #E2E8F0'
                        }}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="font-heading fw-bold text-navy" style={{ color: '#0A192F', fontSize: '0.98rem' }}>
                        {item.question}
                      </span>
                    </div>
                    {iconType === 'arrow' ? (
                      <ChevronDown
                        size={18}
                        className="flex-shrink-0"
                        style={{
                          color: isOpen ? '#D4AF37' : '#64748B',
                          transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                          transition: 'transform 0.25s ease'
                        }}
                      />
                    ) : (
                      <span
                        className="rounded-circle d-inline-flex align-items-center justify-content-center flex-shrink-0"
                        style={{
                          width: '32px',
                          height: '32px',
                          backgroundColor: isOpen ? '#0A192F' : '#F8FAFC',
                          color: isOpen ? '#FACC15' : '#0A192F',
                          border: isOpen ? '1px solid #D4AF37' : '1px solid #CBD5E1',
                          transition: 'all 0.25s ease'
                        }}
                      >
                        {isOpen ? <Minus size={16} /> : <Plus size={16} />}
                      </span>
                    )}
                  </button>

                  {isOpen && (
                    <div className="px-3 px-md-4 pb-3 pb-md-4 pt-0">
                      <div className="pt-3 border-top text-secondary small" style={{ lineHeight: '1.7', borderColor: '#F1F5F9' }}>
                        {item.answer}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default FaqSection;
