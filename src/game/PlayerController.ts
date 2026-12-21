import * as THREE from 'three';
import { AudioManager } from './AudioManager';
import { CharacterRig, createCharacterRig } from './ProceduralModels';
import { ColliderBox } from './WorldManager';

const WORLD_MIN_X = -170;
const WORLD_MAX_X = 215;
const WORLD_MIN_Z = -135;
const WORLD_MAX_Z = 123;

const _moveDir = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

export class PlayerController {
  public readonly rig: CharacterRig;
  public position = new THREE.Vector3(120, 0, 10);
  public rotationY = -Math.PI / 2;
  public velocityY = 0;
  public isGrounded = true;
  public isMoving = false;
  public isRunning = false;
  public health = 100;
  public energy = 100;

  private keys = new Set<string>();
  private keyChars = new Set<string>();
  private touchMove = { x: 0, y: 0 };
  private walkCycle = 0;
  private audio: AudioManager;

  constructor(scene: THREE.Scene, audio: AudioManager) {
    this.audio = audio;
    this.rig = createCharacterRig({
      shirtColor: 0xf8fafc,
      pantsColor: 0x1e3a5f,
      skinColor: 0xd19a66,
      hairColor: 0x18181b,
      accentColor: 0x15803d,
      hasBackpack: true,
    });
    scene.add(this.rig.group);
    this.syncMesh();
  }

  attachListeners() {
    // Capture-phase listener guarantees keys register even inside nested iframes or after button clicks
    document.addEventListener('keydown', this.onKeyDown, { capture: true });
    document.addEventListener('keyup', this.onKeyUp, { capture: true });
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onBlur);
  }

  detachListeners() {
    document.removeEventListener('keydown', this.onKeyDown, { capture: true });
    document.removeEventListener('keyup', this.onKeyUp, { capture: true });
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onBlur);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    const code = e.code;
    const ch = e.key ? e.key.toLowerCase() : '';
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }
    this.keys.add(code);
    if (ch) this.keyChars.add(ch);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
    if (e.key) this.keyChars.delete(e.key.toLowerCase());
  };

  private onBlur = () => {
    this.keys.clear();
    this.keyChars.clear();
  };

  public isPressed(code: string, char?: string): boolean {
    if (this.keys.has(code)) return true;
    if (char && this.keyChars.has(char)) return true;
    return false;
  }

  public getDrivingInput() {
    let throttle = 0;
    let steer = 0;
    if (this.isPressed('KeyW', 'w') || this.isPressed('ArrowUp')) throttle += 1;
    if (this.isPressed('KeyS', 's') || this.isPressed('ArrowDown')) throttle -= 1;
    if (this.isPressed('KeyD', 'd') || this.isPressed('ArrowRight')) steer += 1;
    if (this.isPressed('KeyA', 'a') || this.isPressed('ArrowLeft')) steer -= 1;
    if (Math.abs(this.touchMove.y) > 0.1) throttle += this.touchMove.y;
    if (Math.abs(this.touchMove.x) > 0.1) steer += this.touchMove.x;
    return {
      throttle: THREE.MathUtils.clamp(throttle, -1, 1),
      steer: THREE.MathUtils.clamp(steer, -1, 1),
      handbrake: this.isPressed('Space', ' '),
      boost: this.isPressed('ShiftLeft') || this.isPressed('ShiftRight'),
    };
  }

  setVisible(visible: boolean) {
    this.rig.group.visible = visible;
  }

  setTouchMove(x: number, y: number) {
    this.touchMove.x = x;
    this.touchMove.y = y;
  }

  triggerJump() {
    if (this.isGrounded) {
      this.velocityY = 8.4;
      this.isGrounded = false;
      this.audio.playJump();
    }
  }

  clearInput() {
    this.keys.clear();
    this.keyChars.clear();
    this.touchMove.x = 0;
    this.touchMove.y = 0;
  }

  teleport(x: number, z: number, rotY?: number) {
    this.position.set(x, 0, z);
    this.velocityY = 0;
    this.isGrounded = true;
    if (rotY !== undefined) this.rotationY = rotY;
    this.syncMesh();
  }

  update(
    dt: number,
    cameraYaw: number,
    colliders: ColliderBox[],
    controlsEnabled: boolean
  ) {
    let inputForward = 0;
    let inputRight = 0;

    if (controlsEnabled) {
      if (this.isPressed('KeyW', 'w') || this.isPressed('ArrowUp')) inputForward += 1;
      if (this.isPressed('KeyS', 's') || this.isPressed('ArrowDown')) inputForward -= 1;
      if (this.isPressed('KeyD', 'd') || this.isPressed('ArrowRight')) inputRight += 1;
      if (this.isPressed('KeyA', 'a') || this.isPressed('ArrowLeft')) inputRight -= 1;

      if (Math.abs(this.touchMove.y) > 0.1) inputForward += this.touchMove.y;
      if (Math.abs(this.touchMove.x) > 0.1) inputRight += this.touchMove.x;

      if (this.isPressed('Space', ' ') && this.isGrounded) {
        this.triggerJump();
      }
    }

    const wantRun =
      controlsEnabled &&
      (this.isPressed('ShiftLeft') || this.isPressed('ShiftRight')) &&
      this.energy > 5;

    _forward.set(Math.sin(cameraYaw), 0, Math.cos(cameraYaw));
    _right.crossVectors(_forward, _up).normalize();

    _moveDir.set(0, 0, 0);
    _moveDir.addScaledVector(_forward, inputForward);
    _moveDir.addScaledVector(_right, inputRight);

    const len = _moveDir.length();
    this.isMoving = len > 0.05;
    this.isRunning = this.isMoving && wantRun;

    if (this.isMoving) {
      _moveDir.normalize();
      const speed = this.isRunning ? 16.5 : 9.2;
      const dx = _moveDir.x * speed * dt;
      const dz = _moveDir.z * speed * dt;

      const radius = 0.52;
      const nextX = THREE.MathUtils.clamp(this.position.x + dx, WORLD_MIN_X, WORLD_MAX_X);
      if (!this.collides(nextX, this.position.z, radius, colliders)) {
        this.position.x = nextX;
      }
      const nextZ = THREE.MathUtils.clamp(this.position.z + dz, WORLD_MIN_Z, WORLD_MAX_Z);
      if (!this.collides(this.position.x, nextZ, radius, colliders)) {
        this.position.z = nextZ;
      }

      const targetRot = Math.atan2(_moveDir.x, _moveDir.z);
      let diff = targetRot - this.rotationY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.rotationY += diff * Math.min(1, dt * 13);

      if (this.isRunning) {
        this.energy = Math.max(0, this.energy - dt * 4.5);
      } else {
        this.energy = Math.min(100, this.energy + dt * 2.5);
      }

      if (this.isGrounded) {
        this.audio.playFootstep(this.isRunning);
      }
    } else {
      this.energy = Math.min(100, this.energy + dt * 6.5);
    }

    if (!this.isGrounded) {
      this.velocityY -= 22.0 * dt;
      this.position.y += this.velocityY * dt;
      if (this.position.y <= 0) {
        this.position.y = 0;
        this.velocityY = 0;
        this.isGrounded = true;
      }
    }

    if (this.isMoving && this.isGrounded) {
      const rate = this.isRunning ? 14 : 9;
      this.walkCycle += dt * rate;
      const swing = this.isRunning ? 0.72 : 0.45;
      this.rig.leftLeg.rotation.x = Math.sin(this.walkCycle) * swing;
      this.rig.rightLeg.rotation.x = -Math.sin(this.walkCycle) * swing;
      this.rig.leftArm.rotation.x = -Math.sin(this.walkCycle) * swing * 0.85;
      this.rig.rightArm.rotation.x = Math.sin(this.walkCycle) * swing * 0.85;
      this.rig.body.position.y = Math.abs(Math.sin(this.walkCycle)) * (this.isRunning ? 0.1 : 0.05);
    } else if (!this.isGrounded) {
      this.rig.leftLeg.rotation.x = 0.35;
      this.rig.rightLeg.rotation.x = -0.3;
      this.rig.leftArm.rotation.x = -0.5;
      this.rig.rightArm.rotation.x = -0.5;
      this.rig.body.position.y = 0;
    } else {
      const decay = Math.min(1, dt * 10);
      this.rig.leftLeg.rotation.x = THREE.MathUtils.lerp(this.rig.leftLeg.rotation.x, 0, decay);
      this.rig.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rig.rightLeg.rotation.x, 0, decay);
      this.rig.leftArm.rotation.x = THREE.MathUtils.lerp(this.rig.leftArm.rotation.x, 0, decay);
      this.rig.rightArm.rotation.x = THREE.MathUtils.lerp(this.rig.rightArm.rotation.x, 0, decay);
      this.rig.body.position.y = THREE.MathUtils.lerp(this.rig.body.position.y, 0, decay);
    }

    this.syncMesh();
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

  private syncMesh() {
    this.rig.group.position.copy(this.position);
    this.rig.group.rotation.y = this.rotationY;
  }
}
