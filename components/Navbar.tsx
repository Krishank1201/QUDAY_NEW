import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Language } from '../types';
import { MagneticButton } from './MagneticButton';
import QuDayLogo from './Qu-DayLogo';
import type { ThemeMode } from '../types';

interface NavbarProps {
  lang: Language;
  setLang: (l: Language) => void;
  onNavigate: (page: string) => void;
  onPrefetchRoute?: (page: string) => void;
  currentPage: string;
  onOpenSearch: () => void;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  labels: { home: string; services: string; products: string; news: string; contact: string; about: string };
  serviceItems: { id: string; title: string; desc: string }[];
}

const Navbar: React.FC<NavbarProps> = ({ 
  lang, setLang, onNavigate, onPrefetchRoute, currentPage, onOpenSearch, theme, setTheme, labels, serviceItems
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const isDarkMode = theme === 'night';

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 40);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setHoveredItem(null);
        setIsMobileMenuOpen(false);
        setIsThemeMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, []);

  const menu = [
    { id: 'home', label: labels.home },
    { id: 'services', label: labels.services, hasDropdown: true },
    { id: 'news', label: labels.news },
    { id: 'contact', label: labels.contact },
    { id: 'about', label: labels.about },
  ];

  return (
    <nav 
      className={`fixed top-0 left-0 right-0 z-[50000] transition-all duration-500 select-none ${(isScrolled || currentPage === 'qkd-dashboard' || currentPage !== 'home') ? 'py-3 border-b border-surface-border/40 shadow-lg' : 'py-6 bg-transparent'}`}
      style={(isScrolled || currentPage === 'qkd-dashboard' || currentPage !== 'home') ? { backgroundColor: 'var(--surface-base)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)' } : undefined}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 flex items-center justify-between">
        {/* Dynamic Logo */}
        <motion.div 
          className="flex shrink-0 items-center gap-2 sm:gap-3 cursor-pointer group"
          onClick={() => {
            setIsMobileMenuOpen(false);
            onNavigate('home');
          }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <QuDayLogo size="sm" theme={theme} animated={true} compact />
          <div className="flex flex-col">
            <span className="text-lg sm:text-xl font-display font-black tracking-tighter text-content-main leading-none">Qu‑Day</span>
            <span className="whitespace-nowrap text-[6px] sm:text-[8px] font-mono font-bold tracking-[0.15em] sm:tracking-[0.3em] text-quantum-500/60 uppercase">Quantum Systems</span>
          </div>
        </motion.div>

        {/* Desktop Nav Items */}
        <div className="hidden lg:flex items-center gap-1 bg-surface-panel/15 backdrop-blur-md p-1 rounded-full border border-surface-border/30 relative z-[50001]">
          {menu.map((item) => (
            <div 
              key={item.id} 
              className={`relative animate-fade-in ${hoveredItem === item.id ? 'z-[60000]' : 'z-[50002]'}`}
              onMouseEnter={() => {
                setHoveredItem(item.id);
                onPrefetchRoute?.(item.id);
              }}
              onMouseLeave={() => setHoveredItem(null)}
            >
              <MagneticButton
                onClick={() => onNavigate(item.id)}
                aria-label={item.label}
                aria-current={currentPage === item.id ? 'page' : undefined}
                className={`px-5 py-2.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all relative z-10 cursor-pointer border-none bg-transparent select-none ${
                  currentPage === item.id 
                    ? 'text-quantum-500 font-extrabold' 
                    : 'text-content-dim hover:text-content-main'
                }`}
                glowColor={isDarkMode ? 'rgba(168, 85, 247, 0.25)' : 'rgba(249, 115, 22, 0.20)'}
              >
                {item.label}
              </MagneticButton>
              {currentPage === item.id && (
                <motion.div 
                  layoutId="nav-active"
                  className="absolute inset-0 bg-quantum-500/10 border border-quantum-500/35 rounded-full shadow-[0_0_15px_rgba(168,85,247,0.12)] theme-ir:shadow-[0_0_15px_rgba(239,68,68,0.12)]"
                  transition={{ type: "spring", bounce: 0.15, duration: 0.55 }}
                />
              )}
              
              {/* Dropdown */}
              <AnimatePresence>
                {item.hasDropdown && hoveredItem === item.id && (
                  <motion.div
                    initial={{ opacity: 0, y: 12, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.98 }}
                    className="absolute top-full left-1/2 -translate-x-1/2 pt-4 z-[61000]"
                  >
                    <div className="border-2 border-quantum-500/40 rounded-[2.5rem] p-4 shadow-[0_30px_120px_-15px_rgba(0,0,0,0.95)] backdrop-blur-2xl ring-1 ring-white/5" style={{ backgroundColor: 'var(--surface-base)' }}>
                      {serviceItems.map((service) => (
                        <button
                          key={service.id}
                          onClick={() => onNavigate(service.id)}
                          onMouseEnter={() => onPrefetchRoute?.(service.id)}
                          type="button"
                          role="menuitem"
                          className="w-full text-left px-5 py-4 rounded-[1.8rem] hover:bg-quantum-500/15 transition-all group/item hover:translate-x-2 duration-300 mb-1 last:mb-0 cursor-pointer"
                        >
                          <div className="text-[12px] font-black text-content-main uppercase tracking-widest group-hover/item:text-quantum-500 transition-colors flex items-center gap-2">
                             <div className="w-1.5 h-1.5 rounded-full bg-quantum-500 opacity-0 group-hover/item:opacity-100 transition-opacity"></div>
                             {service.title}
                          </div>
                          <div className="text-[10px] text-content-dim group-hover/item:text-content-main font-medium mt-1.5 transition-colors pl-3.5 border-l border-surface-border group-hover/item:border-quantum-500/45">{service.desc}</div>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>

        {/* Actions & Mobile Toggle */}
        <div className="relative flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1 sm:gap-2.5 p-0.5 sm:p-1 bg-surface-panel/15 rounded-full border border-surface-border/30 backdrop-blur-md">
            <button 
              onClick={onOpenSearch}
              type="button"
              aria-label="Open search"
              className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full text-content-dim hover:text-quantum-500 hover:bg-quantum-500/10 transition-all cursor-pointer"
            >
              <iconify-icon icon="solar:magnifer-linear" width="18"></iconify-icon>
            </button>
            <div className="hidden sm:block w-[1px] h-4 bg-surface-border/40"></div>
            <button 
              onClick={() => setIsThemeMenuOpen((open) => !open)}
              type="button"
              aria-label={`Choose theme. Current theme: ${theme}`}
              aria-expanded={isThemeMenuOpen}
              aria-controls="theme-options"
              className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full text-content-dim hover:text-quantum-500 hover:bg-quantum-500/10 transition-all cursor-pointer"
            >
              <iconify-icon icon={theme === 'night' ? 'solar:moon-linear' : theme === 'evening' ? 'solar:sunset-linear' : 'solar:sun-2-linear'} width="18"></iconify-icon>
            </button>
            <div className="hidden sm:block w-[1px] h-4 bg-surface-border/40"></div>
            
            {/* Language toggle switcher */}
            <div className="h-9 flex items-center bg-surface-base/40 p-0.5 rounded-full border border-surface-border/40 relative overflow-hidden select-none w-[76px] sm:w-[88px]">
              <div 
                className={`absolute left-0.5 top-0.5 bottom-0.5 rounded-full bg-quantum-500/15 border border-quantum-500/40 transition-all duration-300 shadow-[0_0_8px_rgba(168,85,247,0.12)] theme-ir:shadow-[0_0_8px_rgba(239,68,68,0.12)] w-8 sm:w-10 ${lang === Language.DE ? 'translate-x-9 sm:translate-x-11' : ''}`}
              />
              <button
                onClick={() => setLang(Language.EN)}
                type="button"
                aria-label="Switch language to English"
                aria-pressed={lang === Language.EN}
                className={`w-9 sm:w-10 h-full flex items-center justify-center text-[8px] sm:text-[9px] font-mono font-black tracking-wider transition-colors z-10 cursor-pointer ${
                  lang === Language.EN ? 'text-quantum-500' : 'text-content-dim/70 hover:text-content-main'
                }`}
              >
                EN
              </button>
              <button
                onClick={() => setLang(Language.DE)}
                type="button"
                aria-label="Sprache auf Deutsch wechseln"
                aria-pressed={lang === Language.DE}
                className={`w-9 sm:w-10 h-full flex items-center justify-center text-[8px] sm:text-[9px] font-mono font-black tracking-wider transition-colors z-10 cursor-pointer ${
                  lang === Language.DE ? 'text-quantum-500' : 'text-content-dim/70 hover:text-content-main'
                }`}
              >
                DE
              </button>
            </div>
          </div>

          {isThemeMenuOpen && (
            <div
              id="theme-options"
              role="group"
              aria-label="Color theme"
              className="absolute right-0 top-full z-[62000] mt-2 min-w-36 rounded-2xl border border-surface-border bg-surface-base p-2 shadow-xl"
            >
              {(['day', 'evening', 'night'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={theme === mode}
                  onClick={() => {
                    setTheme(mode);
                    setIsThemeMenuOpen(false);
                  }}
                  className={`flex min-h-11 w-full items-center justify-between rounded-xl px-3 text-left text-xs font-semibold capitalize transition-colors ${
                    theme === mode ? 'bg-quantum-500/10 text-quantum-500' : 'text-content-main hover:bg-surface-panel'
                  }`}
                >
                  {mode}
                  {theme === mode && <span aria-hidden="true">✓</span>}
                </button>
              ))}
            </div>
          )}

          {/* Mobile Hamburger Toggle Button */}
          <button 
            onClick={() => setIsMobileMenuOpen(prev => !prev)}
            type="button"
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-navigation"
            className="lg:hidden w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center rounded-full bg-surface-panel/30 border border-surface-border text-content-main hover:text-quantum-500 transition-all cursor-pointer"
            aria-label="Toggle Navigation Menu"
          >
            <iconify-icon icon={isMobileMenuOpen ? 'solar:close-circle-linear' : 'solar:hamburger-menu-linear'} width="22"></iconify-icon>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            id="mobile-navigation"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35, ease: "easeInOut" }}
            className="lg:hidden overflow-hidden bg-surface-base/95 backdrop-blur-2xl border-b border-surface-border shadow-2xl"
          >
            <div className="max-w-7xl mx-auto px-6 py-6 space-y-3">
              {menu.map((item) => (
                <div key={item.id}>
                  <button
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      onNavigate(item.id);
                    }}
                    className={`w-full text-left px-5 py-3.5 rounded-2xl text-xs font-black uppercase tracking-widest transition-all cursor-pointer flex items-center justify-between ${
                      currentPage === item.id 
                        ? 'bg-quantum-500/15 text-quantum-500 border border-quantum-500/30' 
                        : 'text-content-main hover:bg-surface-panel/20'
                    }`}
                  >
                    <span>{item.label}</span>
                    {currentPage === item.id && <span className="w-2 h-2 rounded-full bg-quantum-500 animate-pulse" />}
                  </button>
                  {item.hasDropdown && (
                    <div className="pl-6 pt-2 space-y-2 border-l border-quantum-500/20 ml-5 my-2">
                      {serviceItems.map((service) => (
                        <button
                          key={service.id}
                          onClick={() => {
                            setIsMobileMenuOpen(false);
                            onNavigate(service.id);
                          }}
                          className="w-full text-left min-h-11 py-3 px-3 text-[11px] font-semibold text-content-dim hover:text-quantum-500 transition-colors block"
                        >
                          → {service.title}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;