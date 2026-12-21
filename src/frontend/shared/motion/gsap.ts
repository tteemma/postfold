'use client';

import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);

/** Запрос для запуска пространственных эффектов при разрешённом движении. */
const MOTION_QUERY = '(prefers-reduced-motion: no-preference)';
export { gsap, useGSAP, MOTION_QUERY as motionQuery };
