// Consistent arcade-scale properties for modular toy blocks and marbles.
export const GAME = Object.freeze({dt:1/90,speed:26,radius:.115,marbleDensity:105,marbleDamping:.025,gravity:9.81});
export function blockDensity(d){const base=d.id.startsWith('brace')?1.12:d.shape==='column'||d.id.includes('foot')||d.id.includes('cap')?.94:.78;return base*(d.densityScale??1)}
export const blockContact={friction:.90,restitution:.04,skin:.001};
