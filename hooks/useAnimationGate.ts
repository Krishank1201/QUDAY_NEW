import { useEffect, useState, type RefObject } from 'react';
import { useIsPresent } from 'framer-motion';

const reducedMotionQuery = '(prefers-reduced-motion: reduce)';

export const usePrefersReducedMotion = () => {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(reducedMotionQuery).matches
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia(reducedMotionQuery);
    const handleChange = (event: MediaQueryListEvent) => setPrefersReducedMotion(event.matches);

    setPrefersReducedMotion(mediaQuery.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return prefersReducedMotion;
};

export const useAnimationGate = (
  targetRef: RefObject<Element | null>,
  enabled = true,
  animationEnabled = true
) => {
  const isPresent = useIsPresent();
  const prefersReducedMotion = usePrefersReducedMotion();
  const [documentVisible, setDocumentVisible] = useState(
    () => typeof document === 'undefined' || document.visibilityState === 'visible'
  );
  const [inViewport, setInViewport] = useState(false);

  useEffect(() => {
    const handleVisibilityChange = () => {
      setDocumentVisible(document.visibilityState === 'visible');
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const target = targetRef.current;
    let observer: IntersectionObserver | undefined;
    if (target && 'IntersectionObserver' in window) {
      observer = new IntersectionObserver(([entry]) => setInViewport(entry.isIntersecting));
      observer.observe(target);
    } else {
      setInViewport(true);
    }

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      observer?.disconnect();
    };
  }, [targetRef]);

  const shouldRender = enabled && isPresent && documentVisible && inViewport;
  return {
    shouldRender,
    shouldAnimate: shouldRender && animationEnabled && !prefersReducedMotion,
  };
};
