import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface QuDayLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isDark?: boolean;
  animated?: boolean;
  className?: string;
}

const sizeMap = {
  sm: 38,
  md: 56,
  lg: 96,
  xl: 150,
};

const getPreferredTheme = () => {
  if (typeof window === 'undefined') return false;

  const root = document.documentElement;
  if (root.classList.contains('theme-uv')) return true;
  if (root.classList.contains('theme-ir')) return false;

  return window.matchMedia('(prefers-color-scheme: dark)').matches;
};

const QuDayLogo: React.FC<QuDayLogoProps> = ({
  size = 'md',
  isDark,
  animated = true,
  className = '',
}) => {
  const [resolvedIsDark, setResolvedIsDark] = useState(() => isDark ?? getPreferredTheme());

  useEffect(() => {
    if (typeof isDark === 'boolean') {
      setResolvedIsDark(isDark);
      return;
    }

    const updateTheme = () => setResolvedIsDark(getPreferredTheme());
    updateTheme();

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => updateTheme();

    mediaQuery.addEventListener?.('change', handleChange);
    const observer = new MutationObserver(() => updateTheme());
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    return () => {
      mediaQuery.removeEventListener?.('change', handleChange);
      observer.disconnect();
    };
  }, [isDark]);

  const logoSize = sizeMap[size];
  const src = resolvedIsDark ? '/logo-dark.png' : '/logo-light.png';

  const logoImage = (
    <img
      src={src}
      alt="Qu‑Day logo"
      width={logoSize}
      height={logoSize}
      className={className}
      draggable={false}
    />
  );

  if (!animated) return logoImage;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
    >
      {logoImage}
    </motion.div>
  );
};

export default QuDayLogo;
