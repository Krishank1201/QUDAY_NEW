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
  const logoSize = compact ? baseSize : isNight ? baseSize : Math.round(baseSize * 1.35);
  const imageSrc = isNight
    ? "/quday-dark-purple-ripple-logo.png"
    : isEvening
      ? "/quday-evening-glow-logo.png"
      : "/quday-light-orange-logo.png";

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
        transition: "opacity 220ms ease",
      }}
    />
  );

  if (!animated) return imgElement;

  return (
    <div className={`quday-logo-wrapper ${isNight ? 'quday-logo-night' : ''} ${compact ? 'quday-logo-compact' : ''} inline-flex items-center justify-center select-none`}>
      {imgElement}
    </div>
  );
};

export default QuDayLogo;
