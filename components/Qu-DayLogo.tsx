import React, { useEffect, useState } from "react";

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
        mixBlendMode: "normal",
        filter: resolvedIsDark
          ? "drop-shadow(0 0 18px rgba(168,85,247,0.55)) drop-shadow(0 0 6px rgba(192,132,252,0.22))"
          : "drop-shadow(0 4px 16px rgba(234,88,12,0.25))",
      }}
    />
  );

  if (!animated) return imgElement;

  const wrapperStyle = {
    backgroundColor: resolvedIsDark ? 'rgba(15, 23, 42, 0.24)' : 'rgba(255, 255, 255, 0.96)',
    border: resolvedIsDark ? '1px solid rgba(255, 255, 255, 0.14)' : '1px solid rgba(249, 115, 22, 0.18)',
    borderRadius: '50%',
    padding: resolvedIsDark ? 14 : 12,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: resolvedIsDark
      ? '0 0 28px rgba(168, 85, 247, 0.18), 0 0 0 1px rgba(255, 255, 255, 0.04)'
      : '0 18px 42px -18px rgba(249, 115, 22, 0.28)',
  };

  return (
    <div className="inline-flex items-center justify-center select-none" style={wrapperStyle}>
      {imgElement}
    </div>
  );
};

export default QuDayLogo;
