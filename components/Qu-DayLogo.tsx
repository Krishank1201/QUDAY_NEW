import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";

interface QuDayLogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  isDark?: boolean;
  animated?: boolean;
  className?: string;
}

const sizeMap = { sm: 42, md: 68, lg: 110, xl: 165 };

const getPreferredTheme = () => {
  if (typeof window === "undefined") return false;
  const root = document.documentElement;
  if (root.classList.contains("theme-uv")) return true;
  if (root.classList.contains("theme-ir")) return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
};

const QuDayLogo: React.FC<QuDayLogoProps> = ({
  size = "md",
  isDark,
  animated = true,
  className = "",
}) => {
  const [resolvedIsDark, setResolvedIsDark] = useState(
    () => isDark ?? getPreferredTheme()
  );

  useEffect(() => {
    if (typeof isDark === "boolean") {
      setResolvedIsDark(isDark);
      return;
    }
    const update = () => setResolvedIsDark(getPreferredTheme());
    update();
    const obs = new MutationObserver(update);
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => obs.disconnect();
  }, [isDark]);

  const baseSize = sizeMap[size];
  // Increase light mode logo size by 35% as requested by user
  const logoSize = resolvedIsDark ? baseSize : Math.round(baseSize * 1.35);
  const imageSrc = resolvedIsDark ? "/logo-dark.png" : "/logo-light.png";

  const imgElement = (
    <img
      src={imageSrc}
      alt="Qu-Day Logo"
      width={logoSize}
      height={logoSize}
      className={`object-contain ${className}`}
      style={{
        width: logoSize,
        height: "auto",
        maxHeight: logoSize * 1.25,
        // Screen blend mode for dark mode renders dark background 100% invisible
        mixBlendMode: resolvedIsDark ? "screen" : "normal",
        filter: resolvedIsDark
          ? "drop-shadow(0 0 16px rgba(168,85,247,0.60)) drop-shadow(0 0 4px rgba(192,132,252,0.30))"
          : "drop-shadow(0 4px 14px rgba(255,90,0,0.35))",
      }}
    />
  );

  if (!animated) return imgElement;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, type: "spring", stiffness: 180, damping: 20 }}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.94 }}
      className="inline-flex items-center justify-center select-none cursor-pointer"
    >
      {imgElement}
    </motion.div>
  );
};

export default QuDayLogo;
