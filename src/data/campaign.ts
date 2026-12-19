export interface ChapterMarker {
  code: '01' | '02' | '03' | '04' | '05';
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
    subtitle: 'Six-Axis Robotics · ± 0.04 mm',
    cardTag: '02 · CHASSIS',
    cardText:
      'Every carbon weave is cut and laid by six-axis arms. No guesswork, no margin for error.',
  },
  velocity: {
    title: 'Pure Velocity',
    subtitle: '382 km/h · 1,140 kg Downforce',
    cardTag: '03 · VELOCITY',
    cardText:
      'Air isn’t something we fight. We channel it to pin the chassis to the tarmac at 382 km/h.',
  },
  hand: {
    title: 'Human Touch',
    subtitle: 'Satin Carbon · 24 Units',
    cardTag: '04 · CRAFT',
    cardText:
      'Machines build the frame. Hands finish what you actually feel—every switch, stitch, and carbon curve.',
  },
  driver: {
    wordmark: 'DRIVE',
    cards: [
      {
        id: 'focus',
        corner: 'tl',
        name: 'MARCO BELLINI',
        role: '01 · CHIEF TEST DRIVER',
        avatar: '/media/images/profile-1.jpg',
        quote: '“At 300 km/h, you don’t think. You just feel the front tires talk.”',
      },
      {
        id: 'instinct',
        corner: 'tr',
        name: 'CLAIRE MOREAU',
        role: '02 · HEAD OF AERO',
        avatar: '/media/images/profile-2.jpg',
        quote: '“We didn’t shape a wing to look fast. We shaped it to disappear in the wind.”',
      },
      {
        id: 'control',
        corner: 'bl',
        name: 'TAKUMI SATO',
        role: '03 · CHASSIS LEAD',
        avatar: '/media/images/profile-3.jpg',
        quote: '“Stiff where it counts, alive through the steering wheel.”',
      },
      {
        id: 'purpose',
        corner: 'br',
        name: 'JONAS LIND',
        role: '04 · TRACK ENGINEER',
        avatar: '/media/images/profile-4.jpg',
        quote: '“Twenty-four cars. Not one built to sit in a garage.”',
      },
    ],
  },
};

export const CHAPTERS: ChapterMarker[] = [
  { code: '01', id: 'scene-01', label: 'Form', scrollTarget: 0.0, activateAt: 0.0 },
  { code: '02', id: 'scene-02', label: 'Chassis', scrollTarget: 0.19, activateAt: 0.15 },
  { code: '03', id: 'scene-03', label: 'Velocity', scrollTarget: 0.36, activateAt: 0.31 },
  { code: '04', id: 'scene-hand', label: 'Craft', scrollTarget: 0.56, activateAt: 0.52 },
  { code: '05', id: 'scene-05', label: 'Drive', scrollTarget: 0.68, activateAt: 0.62 },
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
