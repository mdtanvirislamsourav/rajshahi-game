import * as THREE from 'three';
import { NPC_DEFS } from './data/gameData';
import { CharacterRig, createCharacterRig } from './ProceduralModels';
import { NPCDef } from './types';

interface NPCInstance {
  def: NPCDef;
  rig: CharacterRig;
  marker: THREE.Mesh;
  baseY: number;
}

export class NPCManager {
  private instances: NPCInstance[] = [];
  private group = new THREE.Group();

  constructor(scene: THREE.Scene) {
    scene.add(this.group);
    this.spawnAll();
  }

  private spawnAll() {
    const markerGeo = new THREE.OctahedronGeometry(0.26, 0);
    for (const def of NPC_DEFS) {
      const rig = createCharacterRig({
        shirtColor: def.shirtColor,
        pantsColor: def.pantsColor,
        skinColor: def.skinColor,
        hairColor: def.hairColor,
        accentColor: def.accentColor,
      });
      rig.group.position.set(def.x, 0, def.z);
      rig.group.rotation.y = def.rotY;

      const markerMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.7,
        roughness: 0.25,
      });
      const marker = new THREE.Mesh(markerGeo, markerMat);
      marker.position.set(0, 2.35, 0);
      rig.group.add(marker);

      this.group.add(rig.group);
      this.instances.push({ def, rig, marker, baseY: 2.35 });
    }
  }

  update(
    elapsed: number,
    playerX: number,
    playerZ: number,
    activeTargetNpcId?: string
  ) {
    for (let i = 0; i < this.instances.length; i++) {
      const inst = this.instances[i];
      const phase = elapsed * 2.2 + i * 0.9;
      inst.rig.body.position.y = Math.sin(phase) * 0.025;
      inst.rig.leftArm.rotation.x = Math.sin(phase * 0.7) * 0.05;
      inst.rig.rightArm.rotation.x = -Math.sin(phase * 0.7) * 0.05;

      // Highlight mission-relevant NPC marker in golden amber
      const isTarget = activeTargetNpcId === inst.def.id;
      const mat = inst.marker.material as THREE.MeshStandardMaterial;
      if (isTarget) {
        mat.color.setHex(0xfde047);
        mat.emissive.setHex(0xf59e0b);
        mat.emissiveIntensity = 1.1;
        inst.marker.scale.setScalar(1.35);
      } else {
        mat.color.setHex(0x7dd3fc);
        mat.emissive.setHex(0x0284c7);
        mat.emissiveIntensity = 0.45;
        inst.marker.scale.setScalar(0.8);
      }
      inst.marker.position.y = inst.baseY + Math.sin(elapsed * 3 + i) * 0.12;
      inst.marker.rotation.y = elapsed * 1.8;

      // Smoothly turn toward player when close
      const dx = playerX - inst.def.x;
      const dz = playerZ - inst.def.z;
      const distSq = dx * dx + dz * dz;
      if (distSq < 64) {
        const targetAngle = Math.atan2(dx, dz);
        let diff = targetAngle - inst.rig.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        inst.rig.group.rotation.y += diff * 0.08;
      }
    }
  }

  findNearestNpc(x: number, z: number, maxDist = 4.5): NPCDef | null {
    let best: NPCDef | null = null;
    let bestSq = maxDist * maxDist;
    for (const inst of this.instances) {
      const dx = inst.def.x - x;
      const dz = inst.def.z - z;
      const sq = dx * dx + dz * dz;
      if (sq < bestSq) {
        bestSq = sq;
        best = inst.def;
      }
    }
    return best;
  }

  getAllDefs(): NPCDef[] {
    return NPC_DEFS;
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
