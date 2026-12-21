import * as THREE from 'three';

const _desiredPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

const CAMERA_MODES = [
  { label: 'GTA Close', dist: 6.4, pitch: 0.2, shoulder: 0.7 },
  { label: 'Standard', dist: 9.6, pitch: 0.28, shoulder: 0.0 },
  { label: 'Wide', dist: 14.5, pitch: 0.36, shoulder: 0.0 },
];

export class CameraController {
  public yaw = -Math.PI / 2;
  public pitch = 0.24;
  public distance = 9.0;
  public sensitivity = 1.0;
  public pointerLocked = false;

  private modeIndex = 0; // Start in sleek GTA Close over-the-shoulder view!
  private isDragging = false;
  private lastX = 0;
  private lastY = 0;
  private lastLookTime = 0;
  private dom: HTMLElement | null = null;
  private activeLook = true;
  private currentLook = new THREE.Vector3(120, 2, 10);

  attach(dom: HTMLElement) {
    this.dom = dom;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
    dom.addEventListener('contextmenu', this.onContextMenu);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
  }

  detach() {
    if (this.dom) {
      this.dom.removeEventListener('pointerdown', this.onPointerDown);
      this.dom.removeEventListener('wheel', this.onWheel);
      this.dom.removeEventListener('contextmenu', this.onContextMenu);
    }
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
  }

  getModeLabel(): string {
    return CAMERA_MODES[this.modeIndex].label;
  }

  cycleMode(): string {
    this.modeIndex = (this.modeIndex + 1) % CAMERA_MODES.length;
    const mode = CAMERA_MODES[this.modeIndex];
    this.distance = mode.dist;
    this.pitch = mode.pitch;
    return mode.label;
  }

  requestLock() {
    try {
      if (this.dom && document.pointerLockElement !== this.dom && this.dom.requestPointerLock) {
        const res = this.dom.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      }
    } catch {
      // Seamless drag-to-look fallback if sandbox blocks pointer lock
    }
  }

  exitLock() {
    try {
      if (document.pointerLockElement && document.exitPointerLock) {
        document.exitPointerLock();
      }
    } catch {
      // Ignore
    }
  }

  setActive(active: boolean) {
    this.activeLook = active;
    if (!active) {
      this.isDragging = false;
      this.exitLock();
    }
  }

  setYaw(yaw: number) {
    this.yaw = yaw;
  }

  private onPointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.dom;
  };

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private onPointerDown = (e: PointerEvent) => {
    if (!this.activeLook) return;
    // Focus window/canvas so keyboard always responds immediately
    window.focus();
    this.dom?.focus?.();
    this.isDragging = true;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    // Try GTA-style pointer lock on left click
    if (e.button === 0 && !this.pointerLocked) {
      this.requestLock();
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.activeLook) return;
    if (this.pointerLocked) {
      this.yaw -= e.movementX * 0.0038 * this.sensitivity;
      this.pitch = THREE.MathUtils.clamp(
        this.pitch + e.movementY * 0.0028 * this.sensitivity,
        0.06,
        1.0
      );
      this.lastLookTime = performance.now();
      return;
    }
    if (!this.isDragging) return;
    const dx = e.clientX - this.lastX;
    const dy = e.clientY - this.lastY;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    this.yaw -= dx * 0.006 * this.sensitivity;
    this.pitch = THREE.MathUtils.clamp(
      this.pitch + dy * 0.0045 * this.sensitivity,
      0.06,
      1.0
    );
    this.lastLookTime = performance.now();
  };

  private onPointerUp = () => {
    this.isDragging = false;
  };

  private onWheel = (e: WheelEvent) => {
    if (!this.activeLook) return;
    this.distance = THREE.MathUtils.clamp(this.distance + e.deltaY * 0.008, 4.8, 19);
  };

  updateMenuOrbit(camera: THREE.PerspectiveCamera, elapsed: number) {
    const angle = Math.sin(elapsed * 0.14) * 0.55;
    const cx = 95 + Math.sin(angle) * 28;
    const cz = -16 + Math.cos(angle) * 26;
    camera.position.set(cx, 12.5 + Math.sin(elapsed * 0.25) * 1.4, cz);
    camera.lookAt(95, 5.2, -55);
  }

  updateFollow(
    camera: THREE.PerspectiveCamera,
    playerPos: THREE.Vector3,
    isRunning: boolean,
    dt: number
  ) {
    const mode = CAMERA_MODES[this.modeIndex];
    const dist = this.distance;
    const horizDist = Math.cos(this.pitch) * dist;
    const vertDist = Math.sin(this.pitch) * dist + 2.0;

    // Right vector for GTA over-the-shoulder framing
    const shoulderX = -Math.cos(this.yaw) * mode.shoulder;
    const shoulderZ = Math.sin(this.yaw) * mode.shoulder;

    _desiredPos.set(
      playerPos.x - Math.sin(this.yaw) * horizDist + shoulderX,
      Math.max(1.3, playerPos.y + vertDist),
      playerPos.z - Math.cos(this.yaw) * horizDist + shoulderZ
    );

    _targetLook.set(
      playerPos.x + Math.sin(this.yaw) * 1.8 + shoulderX * 0.55,
      playerPos.y + 1.8,
      playerPos.z + Math.cos(this.yaw) * 1.8 + shoulderZ * 0.55
    );

    const lambda = 1 - Math.exp(-11 * dt);
    camera.position.lerp(_desiredPos, lambda);
    this.currentLook.lerp(_targetLook, lambda);
    camera.lookAt(this.currentLook);

    const targetFov = isRunning ? 64 : 56;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 7));
      camera.updateProjectionMatrix();
    }
  }

  updateVehicleChase(
    camera: THREE.PerspectiveCamera,
    vehiclePos: THREE.Vector3,
    vehicleRotY: number,
    speed: number,
    boosting: boolean,
    dt: number
  ) {
    // Gently swing camera behind vehicle when player isn't actively panning mouse
    const idleMs = performance.now() - this.lastLookTime;
    if (idleMs > 900 && Math.abs(speed) > 1.2) {
      let diff = vehicleRotY - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 3.8);
    }

    const chaseDist = 9.2 + Math.min(4.2, Math.abs(speed) * 0.09);
    const chaseHeight = 3.8 + Math.sin(this.pitch) * 3.2;

    _desiredPos.set(
      vehiclePos.x - Math.sin(this.yaw) * chaseDist,
      Math.max(2.2, vehiclePos.y + chaseHeight),
      vehiclePos.z - Math.cos(this.yaw) * chaseDist
    );

    _targetLook.set(
      vehiclePos.x + Math.sin(vehicleRotY) * 3.5,
      vehiclePos.y + 1.5,
      vehiclePos.z + Math.cos(vehicleRotY) * 3.5
    );

    const lambda = 1 - Math.exp(-9 * dt);
    camera.position.lerp(_desiredPos, lambda);
    this.currentLook.lerp(_targetLook, lambda);
    camera.lookAt(this.currentLook);

    // Dynamic GTA speed FOV kick!
    const targetFov = boosting ? 74 : 58 + Math.min(12, Math.abs(speed) * 0.35);
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 6));
      camera.updateProjectionMatrix();
    }
  }
}
