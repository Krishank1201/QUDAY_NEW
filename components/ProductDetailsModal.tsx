
import React from 'react';
import { motion } from 'framer-motion';
import { Product, Language } from '../types';
import { generateProductPDF } from '../services/lazyProductPdf';

interface ProductDetailsModalProps {
  product: Product;
  onClose: () => void;
  lang: Language;
  onNavigate?: (page: string) => void;
}

const ProductDetailsModal: React.FC<ProductDetailsModalProps> = ({ product, onClose, lang, onNavigate }) => {
  return (
    <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-surface-base/95 backdrop-blur-xl" 
        onClick={onClose}
      />
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 50 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 50 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-6xl h-[90vh] rounded-[3rem] overflow-hidden flex flex-col"
        style={{
          background: 'var(--surface-panel)',
          border: '1px solid var(--surface-border)',
          boxShadow: `0 0 80px rgba(var(--accent-rgb), 0.08), 0 25px 60px -15px rgba(0,0,0,0.2)`,
        }}
      >
        {/* Ambient glow orbs */}
        <div className="absolute -top-24 -right-24 w-48 h-48 rounded-full blur-[100px] pointer-events-none opacity-30"
          style={{ background: 'var(--accent)' }} />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 rounded-full blur-[100px] pointer-events-none opacity-15"
          style={{ background: 'var(--secondary-accent)' }} />

        {/* Header */}
        <div className="p-8 md:p-12 flex justify-between items-start shrink-0 relative z-10"
          style={{
            borderBottom: '1px solid var(--surface-border)',
            background: 'var(--surface-base)',
          }}
        >
          <div>
            <div className="flex items-center gap-4 mb-4">
              <span 
                className="px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest"
                style={{
                  background: 'rgba(var(--accent-rgb), 0.1)',
                  color: 'var(--accent)',
                  border: '1px solid rgba(var(--accent-rgb), 0.2)',
                }}
              >
                {product.category}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-widest"
                style={{ color: 'var(--content-sub)' }}>
                ID: {product.id.toUpperCase()}_SYS
              </span>
            </div>
            <h2 className="text-4xl md:text-5xl font-display font-black uppercase tracking-tighter leading-none"
              style={{ color: 'var(--content-main)' }}>
              {product.name}
            </h2>
          </div>
          <button 
            onClick={onClose} 
            className="w-12 h-12 rounded-full flex items-center justify-center transition-all interactive"
            style={{
              background: 'rgba(var(--accent-rgb), 0.06)',
              color: 'var(--content-dim)',
              border: '1px solid var(--surface-border)',
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.background = 'var(--accent)';
              (e.currentTarget as HTMLElement).style.color = 'var(--surface-base)';
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.background = 'rgba(var(--accent-rgb), 0.06)';
              (e.currentTarget as HTMLElement).style.color = 'var(--content-dim)';
            }}
          >
            <iconify-icon icon="solar:close-circle-linear" width="24"></iconify-icon>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-8 md:p-16 custom-scrollbar">
          <div className="max-w-4xl mx-auto space-y-12">
            {!product.details ? (
               <p style={{ color: 'var(--content-dim)' }} className="text-lg">
                 Detailed specifications for this system are currently being compiled. Please contact our engineering team.
               </p>
            ) : (
              product.details.map((section, idx) => {
                if (section.type === 'text') {
                  return (
                    <p key={idx} className="text-lg md:text-xl font-light leading-relaxed"
                      style={{ color: 'var(--content-dim)' }}>
                      {section.content}
                    </p>
                  );
                }
                if (section.type === 'image') {
                  return (
                    <figure key={idx} className="w-full">
                      <div className="rounded-3xl overflow-hidden shadow-2xl"
                        style={{ border: '1px solid var(--surface-border)' }}>
                        <img src={section.src} alt={section.alt} className="w-full h-auto object-cover" />
                      </div>
                      {section.caption && (
                        <figcaption className="mt-4 text-center text-xs font-mono uppercase tracking-widest"
                          style={{ color: 'var(--content-sub)' }}>
                          {section.caption}
                        </figcaption>
                      )}
                    </figure>
                  );
                }
                if (section.type === 'table') {
                  return (
                    <div key={idx} className="overflow-x-auto rounded-3xl shadow-2xl"
                      style={{ border: '1px solid var(--surface-border)' }}>
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr style={{ 
                            background: 'rgba(var(--accent-rgb), 0.06)',
                            borderBottom: '1px solid var(--surface-border)',
                          }}>
                            {section.headers.map((h: string, i: number) => (
                              <th key={i} className="p-6 text-xs font-black uppercase tracking-widest first:pl-8"
                                style={{ color: 'var(--accent)' }}>
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody style={{ background: 'rgba(var(--accent-rgb), 0.02)' }}>
                          {section.rows.map((row: string[], rI: number) => (
                            <tr key={rI} className="transition-colors"
                              style={{ borderBottom: '1px solid var(--surface-border)' }}
                              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(var(--accent-rgb), 0.06)'}
                              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                            >
                              {row.map((cell: string, cI: number) => (
                                <td key={cI} className={`p-6 text-sm font-mono first:pl-8 ${cI === 0 ? 'font-bold' : ''}`}
                                  style={{ color: cI === 0 ? 'var(--content-main)' : 'var(--content-dim)' }}>
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                }
                return null;
              })
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-6 md:p-10 shrink-0 flex flex-col sm:flex-row justify-between items-center gap-4"
          style={{
            borderTop: '1px solid var(--surface-border)',
            background: 'var(--surface-base)',
          }}
        >
            <span className="hidden md:block text-[10px] font-black uppercase tracking-[0.4em]"
              style={{ color: 'var(--content-sub)' }}>
                System Configurator Available
            </span>
            <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
              <button 
                onClick={() => {
                  void generateProductPDF(product, lang).catch((error: unknown) => {
                    console.error('Product PDF generation failed:', error);
                  });
                }}
                className="px-6 py-4 bg-transparent font-black uppercase tracking-[0.2em] text-xs rounded-full transition-all flex items-center justify-center gap-2 interactive cursor-pointer"
                style={{
                  border: '1px solid rgba(var(--accent-rgb), 0.3)',
                  color: 'var(--accent)',
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLElement).style.background = 'var(--accent)';
                  (e.currentTarget as HTMLElement).style.color = 'var(--surface-base)';
                  (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent)';
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.background = 'transparent';
                  (e.currentTarget as HTMLElement).style.color = 'var(--accent)';
                  (e.currentTarget as HTMLElement).style.borderColor = 'rgba(var(--accent-rgb), 0.3)';
                }}
              >
                <iconify-icon icon="solar:document-download-linear" width="18"></iconify-icon>
                <span>{lang === Language.EN ? 'Download Specifications PDF' : 'Spezifikationen PDF'}</span>
              </button>
              <button 
                onClick={() => {
                  onClose();
                  if (onNavigate) onNavigate('contact');
                }}
                className="px-10 py-4 font-black uppercase tracking-[0.3em] text-xs rounded-full transition-all interactive cursor-pointer"
                style={{
                  background: 'var(--accent)',
                  color: 'var(--surface-base)',
                  boxShadow: '0 0 30px rgba(var(--accent-rgb), 0.3)',
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLElement).style.filter = 'brightness(1.15)';
                  (e.currentTarget as HTMLElement).style.boxShadow = '0 0 40px rgba(var(--accent-rgb), 0.5)';
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.filter = 'brightness(1)';
                  (e.currentTarget as HTMLElement).style.boxShadow = '0 0 30px rgba(var(--accent-rgb), 0.3)';
                }}
              >
                  Request Quote
              </button>
            </div>
        </div>

      </motion.div>
    </div>
  );
};

export default ProductDetailsModal;
