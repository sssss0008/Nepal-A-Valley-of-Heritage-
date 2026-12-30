import * as THREE from 'three';

interface Particle {
  active: boolean;
  life: number;
  maxLife: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  gravity: number;
  color: THREE.Color;
}

/**
 * Pooled GPU Points particle emitter with zero per-frame allocations.
 * Drives relic sparkle bursts, prayer-wheel shimmer, brazier embers, and footstep dust.
 */
export class ParticlePool {
  public readonly points: THREE.Points;
  private readonly maxCount = 260;
  private readonly pool: Particle[] = [];
  private readonly positions: Float32Array;
  private readonly colors: Float32Array;
  private cursor = 0;

  constructor(spriteMap: THREE.Texture) {
    this.positions = new Float32Array(this.maxCount * 3);
    this.colors = new Float32Array(this.maxCount * 3);

    for (let i = 0; i < this.maxCount; i++) {
      this.pool.push({
        active: false,
        life: 0,
        maxLife: 1,
        vx: 0,
        vy: 0,
        vz: 0,
        size: 1,
        gravity: 0,
        color: new THREE.Color(1, 0.85, 0.4),
      });
      this.positions[i * 3 + 1] = -999;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.72,
      map: spriteMap,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
  }

  public burst(
    x: number,
    y: number,
    z: number,
    count: number,
    hexColor: number,
    speed = 3.2,
    gravity = -2.2,
    maxLife = 0.85,
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.pool[this.cursor];
      this.cursor = (this.cursor + 1) % this.maxCount;

      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.85) * speed;
      p.active = true;
      p.life = 0;
      p.maxLife = maxLife * (0.65 + Math.random() * 0.65);
      p.vx = Math.cos(ang) * spd;
      p.vy = (0.55 + Math.random() * 1.1) * speed * 0.68;
      p.vz = Math.sin(ang) * spd;
      p.gravity = gravity;
      p.color.setHex(hexColor);

      const idx = this.pool.indexOf(p);
      this.positions[idx * 3] = x;
      this.positions[idx * 3 + 1] = y;
      this.positions[idx * 3 + 2] = z;
      this.colors[idx * 3] = p.color.r;
      this.colors[idx * 3 + 1] = p.color.g;
      this.colors[idx * 3 + 2] = p.color.b;
    }
  }

  public emitEmber(x: number, y: number, z: number): void {
    const p = this.pool[this.cursor];
    const idx = this.cursor;
    this.cursor = (this.cursor + 1) % this.maxCount;

    p.active = true;
    p.life = 0;
    p.maxLife = 0.7 + Math.random() * 0.6;
    p.vx = (Math.random() - 0.5) * 0.7;
    p.vy = 1.6 + Math.random() * 1.4;
    p.vz = (Math.random() - 0.5) * 0.7;
    p.gravity = 0.2;
    p.color.setHex(Math.random() > 0.4 ? 0xffae34 : 0xff5722);

    this.positions[idx * 3] = x + (Math.random() - 0.5) * 0.45;
    this.positions[idx * 3 + 1] = y;
    this.positions[idx * 3 + 2] = z + (Math.random() - 0.5) * 0.45;
  }

  public update(dt: number): void {
    let dirtyPos = false;
    let dirtyCol = false;

    for (let i = 0; i < this.maxCount; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        this.positions[i * 3 + 1] = -999;
        dirtyPos = true;
        continue;
      }

      p.vy += p.gravity * dt;
      this.positions[i * 3] += p.vx * dt;
      this.positions[i * 3 + 1] += p.vy * dt;
      this.positions[i * 3 + 2] += p.vz * dt;
      dirtyPos = true;

      const fade = 1 - p.life / p.maxLife;
      this.colors[i * 3] = p.color.r * fade;
      this.colors[i * 3 + 1] = p.color.g * fade;
      this.colors[i * 3 + 2] = p.color.b * fade;
      dirtyCol = true;
    }

    if (dirtyPos) {
      (this.points.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }
    if (dirtyCol) {
      (this.points.geometry.attributes.color as THREE.BufferAttribute).needsUpdate = true;
    }
  }

  public dispose(): void {
    this.points.geometry.dispose();
    (this.points.material as THREE.Material).dispose();
  }
}
