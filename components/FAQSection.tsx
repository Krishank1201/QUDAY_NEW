import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Language } from '../types';

interface FAQSectionProps {
  lang: Language;
}

const FAQSection: React.FC<FAQSectionProps> = ({ lang }) => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [showAll, setShowAll] = useState(false);

  const faqs = [
    { 
      q: lang === Language.EN ? 'What is Quantum Key Distribution (QKD)?' : 'Was ist Quantum Key Distribution (QKD)?', 
      a: lang === Language.EN ? 'QKD uses the fundamental properties of quantum mechanics to distribute cryptographic keys. Unlike mathematical encryption, eavesdropping disturbs the quantum state, making interception detectable via elevated quantum bit error rates (QBER).' : 'QKD nutzt die grundlegenden Eigenschaften der Quantenmechanik, um kryptografische Schlüssel zu verteilen. Ein Abhörversuch stört den Quantenzustand und wird durch eine erhöhte Quantenbitfehlerrate (QBER) erkennbar.' 
    },
    { 
      q: lang === Language.EN ? 'Why do we need QKD now?' : 'Warum brauchen wir QKD jetzt?', 
      a: lang === Language.EN ? 'The "Harvest Now, Decrypt Later" threat is real. Adversaries are storing encrypted data today to decrypt it once quantum computers become powerful enough. NIST finalized its first post-quantum cryptography standards in 2024, underscoring the urgency to transition to quantum-safe architectures.' : 'Die Bedrohung "Harvest Now, Decrypt Later" ist real. Gegner speichern heute verschlüsselte Daten, um sie zu entschlüsseln, sobald Quantencomputer leistungsfähig genug sind.' 
    },
    { 
      q: lang === Language.EN ? 'Does Qu‑Day hardware integrate with existing fiber?' : 'Lässt sich die Qu‑Day-Hardware in bestehende Glasfasern integrieren?', 
      a: lang === Language.EN ? 'Yes. Our systems are designed to operate over standard telecom dark fiber (C-band/O-band) without requiring a complete overhaul of your existing physical infrastructure.' : 'Ja. Unsere Systeme sind für den Betrieb über Standard-Telekommunikations-Dark-Fiber ausgelegt.' 
    },
    { 
      q: lang === Language.EN ? 'What is the maximum distance for your QKD links?' : 'Was ist die maximale Entfernung für Ihre QKD-Verbindungen?', 
      a: lang === Language.EN ? 'Point-to-point fiber QKD reach depends strongly on fiber attenuation and link budget, typically serving metropolitan and regional spans. For longer distances, trusted nodes or future orbital links (Space-QKD) are explored.' : 'Die Reichweite von Punkt-zu-Punkt-Glasfaser-QKD hängt stark von der Faserdämpfung ab und deckt typischerweise Stadt- und Regionalnetze ab.' 
    },
    { 
      q: lang === Language.EN ? 'Which protocols does Qu‑Day support?' : 'Welche Protokolle unterstützt Qu‑Day?', 
      a: lang === Language.EN ? 'We natively support entanglement-based protocols like BBM92 and E91, as well as prepare-and-measure protocols like BB84 and Reference-Independent QKD (RI-QKD).' : 'Wir unterstützen nativ verschränkungsbasierte Protokolle wie BBM92 und E91.' 
    },
    { 
      q: lang === Language.EN ? 'Is Qu‑Day compliant with government standards?' : 'Ist Qu‑Day konform mit Regierungsstandards?', 
      a: lang === Language.EN ? 'Our architectures are designed with EuroQCI interoperability, FIPS 140-3 principles, and ISO 27001 alignment in mind; formal product certifications remain subject to independent audit.' : 'Unsere Architekturen orientieren sich an EuroQCI-Interoperabilität, FIPS 140-3-Prinzipien und ISO 27001; formale Produktzertifizierungen unterliegen unabhängigen Audits.' 
    },
    { 
      q: lang === Language.EN ? 'What happens if a fiber is cut or tampered with?' : 'Was passiert, wenn eine Faser durchtrennt oder manipuliert wird?', 
      a: lang === Language.EN ? 'Our real-time entanglement monitoring detects the disturbance via QBER/loss thresholds, halts key generation on that link, and routes traffic through alternative configured nodes.' : 'Unsere Echtzeit-Verschränkungsüberwachung erkennt Störungen über QBER- und Verlustschwellen und stoppt die Schlüsselerzeugung auf der betroffenen Verbindung.' 
    },
    { 
      q: lang === Language.EN ? 'Do you offer software visualization?' : 'Bieten Sie Software-Visualisierung an?', 
      a: lang === Language.EN ? 'Absolutely. Our Software Suite provides real-time dashboards for Qubit Visualization and Entanglement Fidelity monitoring.' : 'Absolut. Unsere Software Suite bietet Echtzeit-Dashboards.' 
    },
    { 
      q: lang === Language.EN ? 'How long does a typical deployment take?' : 'Wie lange dauert ein typischer Einsatz?', 
      a: lang === Language.EN ? 'Deployment timelines depend on site assessment, dark-fiber qualification, and classical/quantum integration requirements.' : 'Die Bereitstellungsdauer hängt von der Standortbewertung, der Dark-Fiber-Qualifizierung und den Integrationsanforderungen ab.' 
    },
    { 
      q: lang === Language.EN ? 'Do you provide consulting for quantum transition?' : 'Bieten Sie Beratung für den Quantenübergang an?', 
      a: lang === Language.EN ? 'Yes, our consultancy team helps organizations audit their current cryptographic posture and design a roadmap for quantum resilience.' : 'Ja, unser Beratungsteam hilft Organisationen.' 
    }
  ];

  return (
    <div className="py-24 bg-surface-base">
      <div className="max-w-4xl mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-black font-display uppercase tracking-tighter mb-4 text-content-main">
            {lang === Language.EN ? 'Frequently Asked Questions' : 'Häufig gestellte Fragen'}
          </h2>
        </div>

        <div className="space-y-4">
          {(showAll ? faqs : faqs.slice(0, 3)).map((faq, i) => (
            <div key={i} className="border border-surface-border rounded-2xl overflow-hidden bg-surface-panel/30 shadow-[0_2px_12px_-8px_rgba(15,23,42,0.18)]">
              <button
                onClick={() => setOpenIndex(openIndex === i ? null : i)}
                type="button"
                aria-expanded={openIndex === i}
                aria-controls={`faq-answer-${i}`}
                className="faq-trigger w-full px-5 md:px-8 py-5 md:py-6 min-h-14 text-left flex justify-between items-center hover:bg-surface-panel/50 transition-colors"
              >
                <span className="font-bold text-lg text-content-main pr-8">{faq.q}</span>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center bg-quantum-500/10 text-quantum-500 transition-transform duration-300 ${openIndex === i ? 'rotate-180' : ''}`}>
                  <iconify-icon icon="solar:alt-arrow-down-linear" width="20"></iconify-icon>
                </div>
              </button>
              <AnimatePresence>
                {openIndex === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div id={`faq-answer-${i}`} className="faq-answer px-5 md:px-8 pb-6 text-content-dim font-light leading-relaxed border-t border-surface-border/50 pt-4">
                      {faq.a}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>

        <div className="flex justify-center mt-8">
          <button
            type="button"
            onClick={() => setShowAll(prev => !prev)}
            aria-expanded={showAll}
            className="btn-primary px-6 py-3 rounded-full min-h-11 font-semibold"
          >
            {showAll ? (lang === Language.EN ? 'Show less' : 'Weniger anzeigen') : (lang === Language.EN ? 'Show more' : 'Mehr anzeigen')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default FAQSection;
