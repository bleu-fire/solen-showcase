export interface ChapterMarker {
  code: '01' | '02' | '03' | '04';
  id: string;
  label: string;
  /** Normalized master-timeline scroll position [0..1] to jump directly to this scene */
  scrollTarget: number;
  /** Threshold at which this chapter becomes active */
  activateAt: number;
}

export const BRAND = {
  name: 'SOLEN',
  footerLine: '24 Allocations Worldwide · Edition 01 · © 2026 Solen',
};

export const SCENE_COPY = {
  robot: {
    title: 'Zero Tolerance',
    subtitle: 'Six-Axis Precision · ± 0.04 mm',
    cardTag: '02 · CHASSIS',
    cardText:
      'Aerospace-grade carbon monocoque calibrated by six-axis robotics to ± 0.04 mm.',
  },
  velocity: {
    title: 'Pure Velocity',
    subtitle: '382 km/h · 2.1 s',
    cardTag: '03 · VELOCITY',
    cardText:
      'Active ground-effect aero engineered for 382 km/h stability and 1,140 kg downforce.',
  },
  hand: {
    title: 'Tactile Craft',
    subtitle: 'Satin T1100G Carbon',
    cardTag: '04 · CRAFT',
    cardText:
      'Hand-finished satin carbon bodywork and a bespoke cockpit limited to 24 units.',
  },
  driver: {
    wordmark: 'DRIVE',
    cards: [
      {
        id: 'focus',
        corner: 'tl',
        name: 'ALEXANDER VANCE',
        role: '01 · CHIEF TEST DRIVER',
        avatar: '/media/images/profile-1.jpg',
        quote: '“Silence the noise. Trust the line.”',
      },
      {
        id: 'instinct',
        corner: 'tr',
        name: 'ELENA ROSTOVA',
        role: '02 · LEAD AERO ENGINEER',
        avatar: '/media/images/profile-2.jpg',
        quote: '“Measured in apexes, not seconds.”',
      },
      {
        id: 'control',
        corner: 'bl',
        name: 'KENJI SATO',
        role: '03 · CHASSIS DYNAMICS',
        avatar: '/media/images/profile-3.jpg',
        quote: '“Every gram answers to your hands.”',
      },
      {
        id: 'purpose',
        corner: 'br',
        name: 'LUCAS MEYER',
        role: '04 · FACTORY DRIVER',
        avatar: '/media/images/profile-4.jpg',
        quote: '“Built for the driver. Nothing else.”',
      },
    ],
  },
};

export const CHAPTERS: ChapterMarker[] = [
  { code: '01', id: 'scene-01', label: 'Silhouette', scrollTarget: 0.0, activateAt: 0.0 },
  { code: '02', id: 'scene-02', label: 'Chassis', scrollTarget: 0.19, activateAt: 0.15 },
  { code: '03', id: 'scene-03', label: 'Velocity', scrollTarget: 0.36, activateAt: 0.31 },
  { code: '04', id: 'scene-hand', label: 'Craft', scrollTarget: 0.56, activateAt: 0.52 },
];

export const SCENE_MEDIA = {
  hero: {
    src: '/media/images/hero-silhouette.jpg',
    alt: 'SOLEN hypercar front silhouette glowing in solar amber',
  },
  robot: {
    src: '/media/images/robot-arm.svg',
    alt: 'Six-axis robotic arm silhouetted against solar amber portal',
  },
  velocity: {
    src: '/media/images/kinetic-speed.png',
    alt: 'SOLEN hypercar accelerating at extreme velocity',
  },
  hand: {
    src: '/media/sequences/hand/frame_0001.webp',
    sequencePrefix: '/media/sequences/hand/frame_',
    frameCount: 74,
    alt: 'Tailored hand with mechanical chronograph gliding along satin carbon fender',
  },
  driver: {
    src: '/media/images/driver-wide.jpg',
    alt: 'Racing driver portrait silhouetted against solar amber backdrop',
  },
  sideBackdrop: {
    src: '/media/images/side-car-backdrop.jpg',
    alt: 'SOLEN hypercar side profile in glowing solar amber studio',
  },
  sideCutout: {
    src: '/media/images/side-car-cutout.png',
    alt: 'SOLEN hypercar carbon side profile foreground cutout',
  },
};
