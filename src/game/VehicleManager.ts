import * as THREE from 'three';
import {
  createCar,
  createCityBus,
  createCNG,
  createMotorcycle,
  createRickshaw,
} from './ProceduralModels';
import { ProceduralTextures } from './ProceduralTextures';
import { ColliderBox } from './WorldManager';

export type VehicleKind = 'car' | 'bike' | 'cng' | 'rickshaw' | 'bus';

export interface DrivableVehicle {
  id: string;
  name: string;
  kind: VehicleKind;
  mesh: THREE.Group;
  position: THREE.Vector3;
  rotationY: number;
  speed: number;
  maxSpeed: number;
  boostMaxSpeed: number;
  accel: number;
  turnRate: number;
  radius: number;
  tiltZ: number;
}

const WORLD_MIN_X = -168;
const WORLD_MAX_X = 212;
const WORLD_MIN_Z = -132;
const WORLD_MAX_Z = 121;

export class VehicleManager {
  public readonly vehicles: DrivableVehicle[] = [];
  private group = new THREE.Group();

  constructor(scene: THREE.Scene, textures: ProceduralTextures) {
    scene.add(this.group);
    this.spawnStarterVehicles(textures);
  }

  private addVehicle(cfg: {
    id: string;
    name: string;
    kind: VehicleKind;
    mesh: THREE.Group;
    x: number;
    z: number;
    rotY: number;
    maxSpeed: number;
    boostMaxSpeed: number;
    accel: number;
    turnRate: number;
    radius: number;
  }) {
    cfg.mesh.position.set(cfg.x, 0, cfg.z);
    cfg.mesh.rotation.y = cfg.rotY;
    this.group.add(cfg.mesh);
    this.vehicles.push({
      id: cfg.id,
      name: cfg.name,
      kind: cfg.kind,
      mesh: cfg.mesh,
      position: new THREE.Vector3(cfg.x, 0, cfg.z),
      rotationY: cfg.rotY,
      speed: 0,
      maxSpeed: cfg.maxSpeed,
      boostMaxSpeed: cfg.boostMaxSpeed,
      accel: cfg.accel,
      turnRate: cfg.turnRate,
      radius: cfg.radius,
      tiltZ: 0,
    });
  }

  private spawnStarterVehicles(textures: ProceduralTextures) {
    // Parked right beside player spawn on Talaimari Rd so user can drive immediately!
    this.addVehicle({
      id: 'v_sports_spawn',
      name: 'Rajshahi GT Coupe',
      kind: 'car',
      mesh: createCar(0xdc2626),
      x: 112,
      z: 9.5,
      rotY: -Math.PI / 2,
      maxSpeed: 30,
      boostMaxSpeed: 44,
      accel: 24,
      turnRate: 2.35,
      radius: 1.85,
    });

    this.addVehicle({
      id: 'v_bike_vu',
      name: 'Street Bike 160',
      kind: 'bike',
      mesh: createMotorcycle(),
      x: 103,
      z: -18,
      rotY: -Math.PI / 2,
      maxSpeed: 28,
      boostMaxSpeed: 40,
      accel: 28,
      turnRate: 2.8,
      radius: 1.0,
    });

    this.addVehicle({
      id: 'v_cng_zero',
      name: 'Rajshahi Green CNG',
      kind: 'cng',
      mesh: createCNG(),
      x: 10,
      z: 11.5,
      rotY: -Math.PI / 2,
      maxSpeed: 20,
      boostMaxSpeed: 28,
      accel: 16,
      turnRate: 2.6,
      radius: 1.4,
    });

    this.addVehicle({
      id: 'v_rickshaw_padma',
      name: 'Floral City Rickshaw',
      kind: 'rickshaw',
      mesh: createRickshaw(textures),
      x: 10,
      z: 112,
      rotY: Math.PI,
      maxSpeed: 13,
      boostMaxSpeed: 18,
      accel: 11,
      turnRate: 2.5,
      radius: 1.2,
    });

    this.addVehicle({
      id: 'v_car_bazar',
      name: 'Silk City Sedan',
      kind: 'car',
      mesh: createCar(0x0284c7),
      x: -36,
      z: -8.5,
      rotY: Math.PI / 2,
      maxSpeed: 27,
      boostMaxSpeed: 39,
      accel: 21,
      turnRate: 2.25,
      radius: 1.85,
    });

    this.addVehicle({
      id: 'v_bus_station',
      name: 'Padma Express Bus',
      kind: 'bus',
      mesh: createCityBus(0x1d4ed8),
      x: 14,
      z: -66,
      rotY: 0,
      maxSpeed: 20,
      boostMaxSpeed: 28,
      accel: 12,
      turnRate: 1.55,
      radius: 2.6,
    });
  }

  findNearestVehicle(x: number, z: number, maxDist = 5.0): DrivableVehicle | null {
    let best: DrivableVehicle | null = null;
    let bestSq = maxDist * maxDist;
    for (const v of this.vehicles) {
      const dx = v.position.x - x;
      const dz = v.position.z - z;
      const sq = dx * dx + dz * dz;
      if (sq < bestSq) {
        bestSq = sq;
        best = v;
      }
    }
    return best;
  }

  updateActiveVehicle(
    vehicle: DrivableVehicle,
    dt: number,
    input: { throttle: number; steer: number; handbrake: boolean; boost: boolean },
    colliders: ColliderBox[]
  ) {
    const cap = input.boost ? vehicle.boostMaxSpeed : vehicle.maxSpeed;
    const accelRate = input.boost ? vehicle.accel * 1.55 : vehicle.accel;

    if (input.handbrake) {
      const brakeDrag = Math.max(0, 1 - dt * 5.2);
      vehicle.speed *= brakeDrag;
      if (Math.abs(vehicle.speed) < 0.3) vehicle.speed = 0;
    } else if (input.throttle > 0) {
      vehicle.speed = Math.min(cap, vehicle.speed + accelRate * dt);
    } else if (input.throttle < 0) {
      if (vehicle.speed > 1.5) {
        vehicle.speed = Math.max(0, vehicle.speed - accelRate * 1.9 * dt);
      } else {
        vehicle.speed = Math.max(-cap * 0.42, vehicle.speed - accelRate * 0.85 * dt);
      }
    } else {
      // Natural rolling friction
      const drag = Math.max(0, 1 - dt * 2.1);
      vehicle.speed *= drag;
      if (Math.abs(vehicle.speed) < 0.12) vehicle.speed = 0;
    }

    // Steering scales smoothly with speed (and allows sharper handbrake drifts!)
    const speedFactor = Math.min(1, Math.abs(vehicle.speed) / 5.5);
    const reverseSign = vehicle.speed >= -0.1 ? 1 : -1;
    const driftBonus = input.handbrake ? 1.45 : 1.0;
    if (Math.abs(input.steer) > 0.01 && speedFactor > 0.05) {
      vehicle.rotationY +=
        -input.steer * vehicle.turnRate * driftBonus * speedFactor * reverseSign * dt;
    }

    const vx = Math.sin(vehicle.rotationY) * vehicle.speed;
    const vz = Math.cos(vehicle.rotationY) * vehicle.speed;

    let nextX = THREE.MathUtils.clamp(vehicle.position.x + vx * dt, WORLD_MIN_X, WORLD_MAX_X);
    if (!this.collides(nextX, vehicle.position.z, vehicle.radius, colliders)) {
      vehicle.position.x = nextX;
    } else {
      vehicle.speed *= 0.35;
    }

    let nextZ = THREE.MathUtils.clamp(vehicle.position.z + vz * dt, WORLD_MIN_Z, WORLD_MAX_Z);
    if (!this.collides(vehicle.position.x, nextZ, vehicle.radius, colliders)) {
      vehicle.position.z = nextZ;
    } else {
      vehicle.speed *= 0.35;
    }

    // Subtle arcade body roll/lean on steering
    const targetTilt =
      vehicle.kind === 'bike'
        ? input.steer * speedFactor * 0.32
        : -input.steer * speedFactor * 0.06;
    vehicle.tiltZ = THREE.MathUtils.lerp(vehicle.tiltZ, targetTilt, Math.min(1, dt * 8));

    vehicle.mesh.position.copy(vehicle.position);
    vehicle.mesh.rotation.y = vehicle.rotationY;
    vehicle.mesh.rotation.z = vehicle.tiltZ;
  }

  private collides(x: number, z: number, radius: number, colliders: ColliderBox[]): boolean {
    for (let i = 0; i < colliders.length; i++) {
      const b = colliders[i];
      if (
        x + radius > b.minX &&
        x - radius < b.maxX &&
        z + radius > b.minZ &&
        z - radius < b.maxZ
      ) {
        return true;
      }
    }
    return false;
  }

  getExitSpot(vehicle: DrivableVehicle): { x: number; z: number } {
    const offset = vehicle.kind === 'bus' ? 3.2 : 2.3;
    const leftX = vehicle.position.x + Math.cos(vehicle.rotationY) * offset;
    const leftZ = vehicle.position.z - Math.sin(vehicle.rotationY) * offset;
    return {
      x: THREE.MathUtils.clamp(leftX, WORLD_MIN_X + 2, WORLD_MAX_X - 2),
      z: THREE.MathUtils.clamp(leftZ, WORLD_MIN_Z + 2, WORLD_MAX_Z - 2),
    };
  }

  dispose() {
    this.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
        else m.material.dispose();
      }
    });
  }
}
