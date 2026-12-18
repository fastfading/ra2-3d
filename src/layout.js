// Shared layout of the diorama (world units, y up) so cameras, props and FX agree.
export const LAYOUT = {
  TESLA: { x: -2.45, z: -0.12 },
  PRISM: { x: 2.45, z: -0.12 },
  // world-space impact points for Tesla arcs (tops of the two target dummies + ground)
  TESLA_TARGETS: [
    { x: -3.72, y: 0.80, z: 1.26 },
    { x: -3.80, y: 0.80, z: -1.36 },
  ],
  TESLA_GROUND: [
    { x: -3.25, y: 0.03, z: 0.82 },
    { x: -1.38, y: 0.03, z: 1.42 },
    { x: -3.30, y: 0.03, z: -0.48 },
  ],
  PLATFORM: { w: 8.4, d: 4.8, h: 0.42 },
};

// Camera presets: position, target, fov
// Prism Tower uses the previous (restored) tall-shaft layout cameras.
// Tesla Coil cameras were pulled back for the taller 4.5-unit tower.
export const VIEWS = {
  overview: {
    hero: { pos: [1.0, 3.85, 12.75], target: [-0.95, 1.95, -0.12], fov: 34 },
    front: { pos: [0.0, 3.3, 13.0], target: [-0.4, 2.0, -0.1], fov: 34 },
    top: { pos: [0.3, 12.0, 6.8], target: [-0.3, 0.9, -0.15], fov: 34 },
    low: { pos: [0.0, 1.2, 11.2], target: [-0.5, 2.05, -0.1], fov: 37 },
  },
  tesla: {
    hero: { pos: [-0.7, 3.25, 8.95], target: [-3.35, 2.62, -0.12], fov: 36 },
    front: { pos: [-2.4, 3.2, 9.6], target: [-3.35, 2.62, -0.12], fov: 35 },
    detail: { pos: [-0.55, 4.72, 4.95], target: [-2.45, 4.15, -0.12], fov: 34 },
    low: { pos: [-0.65, 0.85, 8.2], target: [-3.2, 2.75, -0.12], fov: 39 },
  },
  prism: {
    hero: { pos: [-0.2, 3.05, 8.85], target: [1.45, 2.8, -0.1], fov: 38 },
    front: { pos: [1.9, 2.75, 8.6], target: [1.8, 2.8, -0.12], fov: 36 },
    detail: { pos: [4.85, 4.85, 4.6], target: [2.15, 4.08, -0.12], fov: 32 },
    low: { pos: [4.9, 0.7, 6.9], target: [2.15, 2.75, -0.12], fov: 41 },
  },
};
