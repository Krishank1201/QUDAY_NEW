import React, { useEffect, useState } from "react";
import type { ThemeMode } from "../types";

interface QuDayLogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  theme?: ThemeMode;
  isDark?: boolean;
  animated?: boolean;
  compact?: boolean;
  className?: string;
}

const sizeMap = { sm: 42, md: 68, lg: 110, xl: 165 };

const getPreferredTheme = (): ThemeMode => {
  if (typeof window === "undefined") return "day";
  const root = document.documentElement;
  const activeTheme = root.dataset.theme;
  if (activeTheme === "day" || activeTheme === "evening" || activeTheme === "night") return activeTheme;
  if (root.classList.contains("theme-uv")) return "night";
  if (root.classList.contains("theme-ir")) return "day";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "night" : "day";
};

const QuDayLogo: React.FC<QuDayLogoProps> = ({
  size = "md",
  theme,
  isDark,
  animated = true,
  compact = false,
  className = "",
}) => {
  const [resolvedTheme, setResolvedTheme] = useState(getPreferredTheme);
  const activeTheme = theme ?? (typeof isDark === "boolean" ? (isDark ? "night" : "day") : resolvedTheme);

  useEffect(() => {
    if (theme || typeof isDark === "boolean") return;
    const update = () => setResolvedTheme(getPreferredTheme());
    update();
    const obs = new MutationObserver(update);
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme"],
    });
    return () => obs.disconnect();
  }, [isDark, theme]);

  const baseSize = sizeMap[size];
  // Increase light mode logo size by 35% as requested by user
  const isNight = activeTheme === "night";
  const isEvening = activeTheme === "evening";
  const logoSize = isNight ? baseSize : Math.round(baseSize * 1.35);
  const imageSrc = isNight ? "/logo-dark.png" : "/logo-light.png";

  const imgElement = (
    <img
      src={imageSrc}
      alt="Qu-Day emblem"
      width={logoSize}
      height={logoSize}
      className={`object-contain shrink-0 ${className}`}
      style={{
        width: logoSize,
        height: "auto",
        maxHeight: logoSize * 1.25,
        mixBlendMode: "normal",
        filter: isNight ? "drop-shadow(0 0 3px rgba(168,85,247,0.18))" : "none",
      }}
    />
  );

  if (!animated) return imgElement;

  const wrapperStyle: React.CSSProperties = {
    backgroundColor: isNight ? 'transparent' : isEvening ? 'rgba(36, 29, 37, 0.94)' : 'rgba(255, 255, 255, 0.96)',
    border: isNight ? '1px solid transparent' : isEvening ? '1px solid rgba(255, 113, 56, 0.30)' : '1px solid rgba(249, 115, 22, 0.18)',
    borderRadius: '50%',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: isEvening ? '0 8px 24px -10px rgba(255, 113, 56, 0.35), 0 0 18px -6px rgba(165, 107, 255, 0.28)' : 'none',
  };

  return (
    <div className={`quday-logo-wrapper ${isNight ? 'quday-logo-night' : ''} ${compact ? 'quday-logo-compact' : ''} inline-flex items-center justify-center select-none`} style={wrapperStyle}>
      {imgElement}
    </div>
  );
};

export default QuDayLogo;
