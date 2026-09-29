import { useReducedMotion } from 'framer-motion';

/**
 * Campus Aurora Motion System
 * Enforces strict motion tokens & automatically respects prefers-reduced-motion:
 * - micro: 120ms (button clicks, toggles)
 * - standard: 200ms (dropdowns, cards, tabs)
 * - surface: 320ms (route transitions, sheet open)
 */
export function useMotionPreset() {
  const shouldReduceMotion = useReducedMotion();

  return {
    shouldReduceMotion,
    pageTransition: {
      initial: {
        opacity: 0,
        y: shouldReduceMotion ? 0 : 8,
      },
      animate: {
        opacity: 1,
        y: 0,
        transition: {
          duration: shouldReduceMotion ? 0.05 : 0.22,
          ease: 'easeOut',
        },
      },
      exit: {
        opacity: 0,
        y: shouldReduceMotion ? 0 : -6,
        transition: {
          duration: shouldReduceMotion ? 0.05 : 0.15,
        },
      },
    },
    durations: {
      micro: shouldReduceMotion ? 0.01 : 0.12,
      standard: shouldReduceMotion ? 0.01 : 0.2,
      surface: shouldReduceMotion ? 0.01 : 0.32,
    },
    spring: {
      type: 'spring' as const,
      stiffness: shouldReduceMotion ? 1000 : 400,
      damping: shouldReduceMotion ? 100 : 30,
    },
  };
}
