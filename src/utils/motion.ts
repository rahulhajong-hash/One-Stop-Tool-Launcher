import type {Transition} from 'motion/react';

export const REORDER_SPRING: Transition = {
  type: 'spring',
  stiffness: 460,
  damping: 34,
  mass: 0.85,
};

export const TACTILE_EASE = [0.16, 1, 0.3, 1] as const;
