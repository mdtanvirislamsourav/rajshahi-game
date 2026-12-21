import * as THREE from 'three';
import { MANGO_SPAWN_POINTS } from './data/gameData';
import {
  createBench,
  createCar,
  createCityBus,
  createCNG,
  createCollectibleMango,
  createCountryBoat,
  createMangoTree,
  createMissionBeacon,
  createMotorcycle,
  createPalmTree,
  createRickshaw,
  createSignBoard,
  createStreetLamp,
} from './ProceduralModels';
import { ProceduralTextures } from './ProceduralTextures';
import { WeatherType } from './types';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

interface TrafficAgent {
  mesh: THREE.Group;
  axis: 'x' | 'z';
  dir: 1 | -1;
  lanePos: number;
  speed: number;
  min: number;
  max: number;
}

interface MangoPickup {
  id: string;
  x: number;
  z: number;
  mesh: THREE.Group;
  collected: boolean;
}

interface BoatAgent {
  mesh: THREE.Group;
  baseX: number;
  baseZ: number;
  speed: number;
  dir: 1 | -1;
  phase: number;
}

export class WorldManager {
  public readonly colliders: ColliderBox[] = [];
  public readonly beacon: THREE.Group;

  private scene: THREE.Scene;
  private textures: ProceduralTextures;
  private root = new THREE.Group();
  private traffic: TrafficAgent[] = [];
  private boats: BoatAgent[] = [];
  private mangoes: MangoPickup[] = [];
  private lampBulbMats: THREE.MeshStandardMaterial[] = [];
  private nightWindowMats: THREE.MeshStandardMaterial[] = [];
  private waterMesh!: THREE.Mesh;
  private waterTex!: THREE.CanvasTexture;
  private rainPoints!: THREE.Points;
  private sunDisc!: THREE.Mesh;
  private roverProto!: THREE.Group;
  private sunsetLanternMat!: THREE.MeshStandardMaterial;

  // Lighting refs for dynamic day/night cycle
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;

  constructor(scene: THREE.Scene, textures: ProceduralTextures) {
    this.scene = scene;
    this.textures = textures;
    this.scene.add(this.root);

    this.setupLighting();
    this.buildTerrainAndRiver();
    this.buildRoadNetwork();
    this.buildVarendraUniversity();
    this.buildStudentMessAndKazla();
    this.buildZeroPoint();
    this.buildShahebBazar();
    this.buildRajshahiCollege();
    this.buildRailwayStation();
    this.buildRajshahiUniversity();
    this.buildCentralParkAndZoo();
    this.buildMangoOrchard();
    this.buildNaturalHorizonFoliage();
    this.spawnTraffic();
    this.spawnBoats();
    this.spawnCollectibleMangoes();
    this.buildRainSystem();

    this.beacon = createMissionBeacon();
    this.root.add(this.beacon);
  }

  private addCollider(cx: number, cz: number, w: number, d: number) {
    this.colliders.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
    });
  }

  private setupLighting() {
    this.hemiLight = new THREE.HemisphereLight(0xb8dcff, 0x4c6b3a, 0.72);
    this.hemiLight.position.set(0, 80, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d0, 1.85);
    this.sunLight.position.set(90, 95, 65);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 360;
    const d = 140;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
    this.rimLight.position.set(-120, 40, -90);
    this.scene.add(this.rimLight);

    // Warm sun disc hanging over the southern Padma horizon for golden sunsets
    this.sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(18, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xffd166 })
    );
    this.sunDisc.position.set(0, 80, 270);
    this.scene.add(this.sunDisc);
  }

  private buildTerrainAndRiver() {
    // Extended world grass plane so horizon blends softly into fog (zero void!)
    const groundMat = new THREE.MeshStandardMaterial({
      map: this.textures.getGrassTexture(36, 36),
      roughness: 0.94,
      metalness: 0,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(760, 760), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.root.add(ground);

    // Sandy Padma riverbank embankment
    const sandMat = new THREE.MeshStandardMaterial({
      map: this.textures.getSandTexture(),
      roughness: 0.96,
    });
    const bank = new THREE.Mesh(new THREE.PlaneGeometry(760, 26), sandMat);
    bank.rotation.x = -Math.PI / 2;
    bank.position.set(0, 0.03, 128);
    bank.receiveShadow = true;
    this.root.add(bank);

    // Wide Padma River water surface
    this.waterTex = this.textures.getWaterTexture();
    const waterMat = new THREE.MeshStandardMaterial({
      map: this.waterTex,
      color: 0x2484a3,
      roughness: 0.16,
      metalness: 0.45,
    });
    this.waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(780, 260), waterMat);
    this.waterMesh.rotation.x = -Math.PI / 2;
    this.waterMesh.position.set(0, -0.35, 265);
    this.root.add(this.waterMesh);

    // Opposite distant river char / sandbar horizon line
    const charMat = new THREE.MeshStandardMaterial({
      color: 0x4c6b47,
      roughness: 0.95,
    });
    for (let i = -3; i <= 3; i++) {
      const hill = new THREE.Mesh(
        new THREE.CylinderGeometry(45, 78, 10 + Math.abs(i % 2) * 5, 10),
        charMat
      );
      hill.position.set(i * 95, 3, 350 + (i % 2) * 18);
      this.root.add(hill);
    }

    // Padma Promenade Walkway (paved riverside embankment path)
    const promMat = new THREE.MeshStandardMaterial({
      map: this.textures.getSidewalkTexture(),
      roughness: 0.88,
    });
    const prom = new THREE.Mesh(new THREE.BoxGeometry(220, 0.16, 11), promMat);
    prom.position.set(0, 0.08, 118);
    prom.receiveShadow = true;
    this.root.add(prom);

    // Decorative Promenade Railing
    const railMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.65,
      roughness: 0.4,
    });
    const railBar = new THREE.Mesh(new THREE.BoxGeometry(218, 0.12, 0.12), railMat);
    railBar.position.set(0, 1.05, 123.3);
    this.root.add(railBar);
    for (let x = -105; x <= 105; x += 6) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 0.14), railMat);
      post.position.set(x, 0.55, 123.3);
      this.root.add(post);
    }

    // Promenade benches & lamps
    for (let x = -80; x <= 80; x += 26) {
      const bench = createBench();
      bench.position.set(x, 0.16, 116);
      bench.rotation.y = Math.PI;
      this.root.add(bench);

      const lamp = createStreetLamp();
      lamp.group.position.set(x + 6, 0.16, 122.4);
      lamp.group.rotation.y = -Math.PI / 2;
      this.root.add(lamp.group);
      this.lampBulbMats.push(lamp.bulbMat);
    }

    // Sunset Viewpoint Gazebo / Lantern at (0, 118)
    const padmaSign = createSignBoard(
      this.textures,
      'পদ্মা নদীর পাড়',
      'PADMA RIVER PROMENADE',
      7.2,
      2.0,
      '#0c4a6e',
      '#fef3c7',
      '#fb923c'
    );
    padmaSign.position.set(-18, 3.2, 114);
    padmaSign.rotation.y = Math.PI;
    this.root.add(padmaSign);
    [-21, -15].forEach((px) => {
      const p = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.14, 3.2, 8),
        railMat
      );
      p.position.set(px, 1.6, 114);
      this.root.add(p);
    });

    // Golden Viewpoint Lantern pillar (for Mission 12: Watch the Sunset)
    const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 3.2, 8), railMat);
    lp.position.set(0, 1.6, 121.8);
    this.sunsetLanternMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf97316,
      emissiveIntensity: 1.0,
      roughness: 0.2,
    });
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 14), this.sunsetLanternMat);
    globe.position.set(0, 3.6, 121.8);
    this.root.add(lp, globe);
  }

  private buildRoadNetwork() {
    const roadHMat = new THREE.MeshStandardMaterial({
      map: this.textures.getAsphaltTexture(true),
      roughness: 0.85,
      metalness: 0.05,
    });
    const roadVMat = new THREE.MeshStandardMaterial({
      map: this.textures.getAsphaltTexture(false),
      roughness: 0.85,
      metalness: 0.05,
    });
    const walkMat = new THREE.MeshStandardMaterial({
      map: this.textures.getSidewalkTexture(),
      roughness: 0.9,
    });

    // Main East-West Highway (Shaheb Bazar – Zero Point – Kazla – Talaimari – RU)
    const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(420, 14), roadHMat);
    mainRoad.rotation.x = -Math.PI / 2;
    mainRoad.position.set(15, 0.05, 0);
    mainRoad.receiveShadow = true;
    this.root.add(mainRoad);

    // Sidewalks flanking main highway
    [-8.5, 8.5].forEach((sz) => {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(420, 0.14, 3), walkMat);
      sw.position.set(15, 0.07, sz);
      sw.receiveShadow = true;
      this.root.add(sw);
    });

    // North-South Central Avenue (Railway Station – Zero Point – Padma River)
    const nsRoad = new THREE.Mesh(new THREE.PlaneGeometry(12, 236), roadVMat);
    nsRoad.rotation.x = -Math.PI / 2;
    nsRoad.position.set(0, 0.06, 6);
    nsRoad.receiveShadow = true;
    this.root.add(nsRoad);

    // University Link Road (Kazla -> Varendra University north)
    const uniRoadMat = new THREE.MeshStandardMaterial({
      map: this.textures.getAsphaltTexture(false),
      roughness: 0.85,
    });
    const uniRoad = new THREE.Mesh(new THREE.PlaneGeometry(10, 26), uniRoadMat);
    uniRoad.rotation.x = -Math.PI / 2;
    uniRoad.position.set(95, 0.055, -13);
    uniRoad.receiveShadow = true;
    this.root.add(uniRoad);

    // Orchard Access Path (South from Talaimari)
    const orchardPath = new THREE.Mesh(
      new THREE.PlaneGeometry(7, 46),
      new THREE.MeshStandardMaterial({ map: this.textures.getCampusBrickPath(), roughness: 0.9 })
    );
    orchardPath.rotation.x = -Math.PI / 2;
    orchardPath.position.set(84, 0.045, 29);
    this.root.add(orchardPath);

    // Streetlamps along main road
    for (let x = -110; x <= 170; x += 28) {
      if (Math.abs(x) < 12) continue;
      const lampN = createStreetLamp();
      lampN.group.position.set(x, 0, -8.5);
      lampN.group.rotation.y = -Math.PI / 2;
      this.root.add(lampN.group);
      this.lampBulbMats.push(lampN.bulbMat);
    }
    for (let z = -70; z <= 96; z += 28) {
      if (Math.abs(z) < 14) continue;
      const lampE = createStreetLamp();
      lampE.group.position.set(7.5, 0, z);
      lampE.group.rotation.y = Math.PI;
      this.root.add(lampE.group);
      this.lampBulbMats.push(lampE.bulbMat);
    }
  }

  private buildVarendraUniversity() {
    // Campus ground lawn (X: 55..135, Z: -102..-24)
    const lawn = new THREE.Mesh(
      new THREE.PlaneGeometry(82, 78),
      new THREE.MeshStandardMaterial({
        map: this.textures.getCampusLawnTexture(),
        roughness: 0.92,
      })
    );
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(95, 0.04, -63);
    lawn.receiveShadow = true;
    this.root.add(lawn);

    // Brick pedestrian paths inside campus
    const pathMat = new THREE.MeshStandardMaterial({
      map: this.textures.getCampusBrickPath(),
      roughness: 0.88,
    });
    const centralWalk = new THREE.Mesh(new THREE.PlaneGeometry(8, 58), pathMat);
    centralWalk.rotation.x = -Math.PI / 2;
    centralWalk.position.set(95, 0.06, -54);
    this.root.add(centralWalk);

    const crossWalk = new THREE.Mesh(new THREE.PlaneGeometry(58, 5), pathMat);
    crossWalk.rotation.x = -Math.PI / 2;
    crossWalk.position.set(95, 0.06, -52);
    this.root.add(crossWalk);

    // Low perimeter wall with wide open entrance gate at (95, -24)
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xe5e0d5, roughness: 0.82 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.65 });
    const wallSegs: [number, number, number, number][] = [
      [72, -24, 34, 0.8],
      [118, -24, 34, 0.8],
      [54.5, -63, 0.8, 78],
      [135.5, -63, 0.8, 78],
      [95, -102, 82, 0.8],
    ];
    wallSegs.forEach(([wx, wz, ww, wd]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(ww, 2.2, wd), wallMat);
      m.position.set(wx, 1.1, wz);
      m.castShadow = true;
      m.receiveShadow = true;
      this.root.add(m);
      this.addCollider(wx, wz, ww, wd);
    });

    // === ICONIC GRAND ENTRANCE GATE ===
    const pillarGeo = new THREE.BoxGeometry(2.2, 7.2, 2.2);
    [89, 101].forEach((px) => {
      const pillar = new THREE.Mesh(pillarGeo, wallMat);
      pillar.position.set(px, 3.6, -24);
      pillar.castShadow = true;
      this.root.add(pillar);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.6, 2.6), trimMat);
      cap.position.set(px, 7.3, -24);
      this.root.add(cap);
      this.addCollider(px, -24, 2.2, 2.2);
    });
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(15.2, 2.8, 2.1), trimMat);
    lintel.position.set(95, 7.8, -24);
    lintel.castShadow = true;
    this.root.add(lintel);

    const vuGateSign = createSignBoard(
      this.textures,
      'বরেন্দ্র বিশ্ববিদ্যালয়',
      'VARENDRA UNIVERSITY · RAJSHAHI',
      13.6,
      2.3,
      '#064e3b',
      '#fef3c7',
      '#fbbf24'
    );
    vuGateSign.position.set(95, 7.8, -22.9);
    this.root.add(vuGateSign);

    const vuGateSignBack = vuGateSign.clone();
    vuGateSignBack.position.z = -25.1;
    vuGateSignBack.rotation.y = Math.PI;
    this.root.add(vuGateSignBack);

    // Security Guard Booth
    const booth = new THREE.Mesh(new THREE.BoxGeometry(3, 2.8, 2.4), wallMat);
    booth.position.set(85.5, 1.4, -27);
    booth.castShadow = true;
    this.root.add(booth);
    this.addCollider(85.5, -27, 3, 2.4);

    // === CSE DEPARTMENT & WALK-IN COMPUTER LAB (West Wing: X=66..86, Z=-78..-58) ===
    const floorMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 });
    const labWallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.75 });
    const winGlassMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.12,
      roughness: 0.15,
      metalness: 0.35,
      transparent: true,
      opacity: 0.55,
    });
    this.nightWindowMats.push(winGlassMat);

    // Lab floor slab
    const labFloor = new THREE.Mesh(new THREE.BoxGeometry(20, 0.2, 18), floorMat);
    labFloor.position.set(76, 0.1, -67);
    labFloor.receiveShadow = true;
    this.root.add(labFloor);

    // Open-front roof & back/side walls so player walks straight into the lab!
    const labBack = new THREE.Mesh(new THREE.BoxGeometry(20, 5.6, 0.6), labWallMat);
    labBack.position.set(76, 2.8, -75.7);
    labBack.castShadow = true;
    const labLeft = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5.6, 18), labWallMat);
    labLeft.position.set(66.3, 2.8, -67);
    const labRight = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5.6, 18), winGlassMat);
    labRight.position.set(85.7, 2.8, -67);
    const labRoof = new THREE.Mesh(new THREE.BoxGeometry(21.2, 0.7, 19.2), trimMat);
    labRoof.position.set(76, 5.9, -67);
    labRoof.castShadow = true;
    this.root.add(labBack, labLeft, labRight, labRoof);

    // Upper floor academic facade above the lab for authentic university scale
    const upperBlock = new THREE.Mesh(
      new THREE.BoxGeometry(20.6, 4.6, 17.6),
      new THREE.MeshStandardMaterial({
        map: this.textures.getBuildingFacadeTexture('#f8fafc', '#38bdf8', 5, 1),
        roughness: 0.6,
      })
    );
    upperBlock.position.set(76, 8.5, -67);
    upperBlock.castShadow = true;
    this.root.add(upperBlock);

    this.addCollider(76, -75.7, 20, 0.8);
    this.addCollider(66.3, -67, 0.8, 18);

    const cseSign = createSignBoard(
      this.textures,
      'সিএসই বিভাগ ও ল্যাব',
      'CSE DEPARTMENT · COMPUTER LAB',
      11,
      1.8,
      '#0f172a',
      '#f8fafc',
      '#34d399'
    );
    cseSign.position.set(76, 6.2, -57.2);
    this.root.add(cseSign);

    // Computer Lab Workstations (desks + glowing code monitors)
    const screenMat = new THREE.MeshStandardMaterial({
      map: this.textures.getCodeScreenTexture(),
      emissive: new THREE.Color(0x0ea5e9),
      emissiveIntensity: 0.35,
      roughness: 0.2,
    });
    const deskMat = new THREE.MeshStandardMaterial({ color: 0x785535, roughness: 0.75 });
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        const dx = 71 + col * 5;
        const dz = -71 + row * 5.2;
        const desk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 1.3), deskMat);
        desk.position.set(dx, 1.0, dz);
        const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0, 1.1), trimMat);
        legL.position.set(dx - 1.4, 0.5, dz);
        const legR = legL.clone();
        legR.position.x = dx + 1.4;
        const mon = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.08), screenMat);
        mon.position.set(dx, 1.5, dz - 0.3);
        this.root.add(desk, legL, legR, mon);
      }
    }

    // === CENTRAL LIBRARY (East-North Wing: X=102..124, Z=-80..-64) ===
    const libFloor = new THREE.Mesh(new THREE.BoxGeometry(20, 0.2, 16), floorMat);
    libFloor.position.set(113, 0.1, -72);
    this.root.add(libFloor);

    const libBack = new THREE.Mesh(new THREE.BoxGeometry(20, 5.6, 0.6), labWallMat);
    libBack.position.set(113, 2.8, -79.7);
    const libRight = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5.6, 16), labWallMat);
    libRight.position.set(122.7, 2.8, -72);
    const libRoof = new THREE.Mesh(
      new THREE.BoxGeometry(21.2, 0.8, 17.2),
      new THREE.MeshStandardMaterial({ color: 0x0c4a6e, roughness: 0.55 })
    );
    libRoof.position.set(113, 5.9, -72);
    libRoof.castShadow = true;
    this.root.add(libBack, libRight, libRoof);
    this.addCollider(113, -79.7, 20, 0.8);
    this.addCollider(122.7, -72, 0.8, 16);

    const libSign = createSignBoard(
      this.textures,
      'কেন্দ্রীয় গ্রন্থাগার',
      'CENTRAL LIBRARY',
      9.6,
      1.7,
      '#0c4a6e',
      '#fef3c7',
      '#38bdf8'
    );
    libSign.position.set(113, 6.2, -63.4);
    this.root.add(libSign);

    // Tall Bookshelves with colorful book spines
    const shelfMat = new THREE.MeshStandardMaterial({ color: 0x5c3419, roughness: 0.82 });
    const bookColors = [0xdc2626, 0x2563eb, 0x16a34a, 0xd97706, 0x7c3aed];
    for (let i = 0; i < 4; i++) {
      const sx = 107 + i * 3.8;
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.2, 0.65), shelfMat);
      shelf.position.set(sx, 1.6, -77.6);
      this.root.add(shelf);
      const bookRow = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 0.45, 0.72),
        new THREE.MeshStandardMaterial({ color: bookColors[i % bookColors.length], roughness: 0.7 })
      );
      bookRow.position.set(sx, 2.2, -77.6);
      this.root.add(bookRow);
    }

    // === ROBOTICS SOCIETY PAVILION (East Side: X=112..126, Z=-56..-44) ===
    const roboFloor = new THREE.Mesh(
      new THREE.BoxGeometry(12, 0.18, 10),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
    );
    roboFloor.position.set(119, 0.09, -50);
    this.root.add(roboFloor);

    const roboCanopy = new THREE.Mesh(
      new THREE.BoxGeometry(12.6, 0.35, 10.6),
      new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45, metalness: 0.3 })
    );
    roboCanopy.position.set(119, 4.2, -50);
    roboCanopy.castShadow = true;
    this.root.add(roboCanopy);
    [
      [113.5, -54.5],
      [124.5, -54.5],
      [113.5, -45.5],
      [124.5, -45.5],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 4.2, 8),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 })
      );
      post.position.set(px, 2.1, pz);
      this.root.add(post);
    });

    const roboSign = createSignBoard(
      this.textures,
      'রোবোটিক্স সোসাইটি',
      'VU ROBOTICS SOCIETY',
      8.5,
      1.5,
      '#042f2e',
      '#ccfbf1',
      '#14b8a6'
    );
    roboSign.position.set(119, 4.8, -44.6);
    this.root.add(roboSign);

    // Workbench & Articulated Prototype Rover Robot!
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 1.0, 1.8),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.4 })
    );
    bench.position.set(121, 0.5, -52);
    this.root.add(bench);
    this.addCollider(121, -52, 3.8, 1.8);

    this.roverProto = new THREE.Group();
    this.roverProto.position.set(121, 1.0, -52);
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.32, 0.8),
      new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.55, roughness: 0.3 })
    );
    chassis.position.y = 0.25;
    const sensorMast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.6, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8, roughness: 0.2 })
    );
    sensorMast.position.set(0.25, 0.65, 0);
    const camHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.16, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x14b8a6, emissiveIntensity: 0.6 })
    );
    camHead.position.set(0.28, 0.95, 0);
    this.roverProto.add(chassis, sensorMast, camHead);
    this.root.add(this.roverProto);

    // === STUDENT CAFETERIA & MAMA'S TEA STALL (West-South Lawn: X=66, Z=-42) ===
    const cafeRoof = new THREE.Mesh(
      new THREE.BoxGeometry(10, 0.32, 8),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65 })
    );
    cafeRoof.position.set(66, 3.8, -42);
    cafeRoof.castShadow = true;
    this.root.add(cafeRoof);
    [
      [61.5, -45.5],
      [70.5, -45.5],
      [61.5, -38.5],
      [70.5, -38.5],
    ].forEach(([px, pz]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.8, 8), shelfMat);
      p.position.set(px, 1.9, pz);
      this.root.add(p);
    });
    const cafeSign = createSignBoard(
      this.textures,
      'ক্যাফেটেরিয়া ও চা স্টল',
      'VU CAFETERIA · HOT CHA',
      7.4,
      1.4,
      '#78350f',
      '#fef3c7',
      '#facc15'
    );
    cafeSign.position.set(66, 4.4, -37.8);
    this.root.add(cafeSign);

    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.1, 1.2), shelfMat);
    counter.position.set(66, 0.55, -43);
    this.root.add(counter);
    this.addCollider(66, -43, 3.6, 1.2);

    // === UNIVERSITY EVENT STAGE (North Lawn: X=95, Z=-86) ===
    const stage = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.9, 8),
      new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.6 })
    );
    stage.position.set(95, 0.45, -88);
    stage.receiveShadow = true;
    this.root.add(stage);

    const backdrop = new THREE.Mesh(
      new THREE.BoxGeometry(14, 5.2, 0.5),
      new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.5 })
    );
    backdrop.position.set(95, 3.5, -91.5);
    this.root.add(backdrop);
    this.addCollider(95, -91.5, 14, 1);

    const festSign = createSignBoard(
      this.textures,
      'বার্ষিক আম ও সাংস্কৃতিক উৎসব',
      'VU SPRING & MANGO FESTIVAL',
      11.2,
      2.2,
      '#3b0764',
      '#fef08a',
      '#f472b6'
    );
    festSign.position.set(95, 4.2, -91.1);
    this.root.add(festSign);

    // Colorful triangular bunting festoons across the quad
    const festColors = [0xef4444, 0xfacc15, 0x22c55e, 0xec4899, 0x38bdf8];
    for (let i = 0; i < 12; i++) {
      const fx = 84 + i * 2;
      const flag = new THREE.Mesh(
        new THREE.ConeGeometry(0.42, 0.85, 3),
        new THREE.MeshStandardMaterial({ color: festColors[i % festColors.length], roughness: 0.6 })
      );
      flag.rotation.z = Math.PI;
      flag.position.set(fx, 5.8 - Math.sin((i / 11) * Math.PI) * 0.8, -82);
      this.root.add(flag);
    }

    // Lush campus trees & benches
    [
      [62, -32],
      [78, -32],
      [112, -32],
      [126, -34],
      [62, -88],
      [126, -86],
    ].forEach(([tx, tz]) => {
      const tree = createMangoTree(true, 1.05);
      tree.position.set(tx, 0, tz);
      this.root.add(tree);
      this.addCollider(tx, tz, 1.2, 1.2);
    });

    [
      [88, -38],
      [102, -38],
      [88, -58],
      [102, -58],
    ].forEach(([bx, bz]) => {
      const b = createBench();
      b.position.set(bx, 0, bz);
      this.root.add(b);
    });
  }

  private buildStudentMessAndKazla() {
    // Padma Student Mess / Accommodation (X: 48, Z: 24)
    const messMat = new THREE.MeshStandardMaterial({
      map: this.textures.getBuildingFacadeTexture('#dbeafe', '#1e3a8a', 4, 2),
      roughness: 0.72,
    });
    const mess = new THREE.Mesh(new THREE.BoxGeometry(16, 8.2, 12), messMat);
    mess.position.set(48, 4.1, 27);
    mess.castShadow = true;
    mess.receiveShadow = true;
    this.root.add(mess);
    this.addCollider(48, 27, 16, 12);

    const messSign = createSignBoard(
      this.textures,
      'পদ্মা ছাত্রাবাস',
      'PADMA STUDENT MESS',
      7.4,
      1.8,
      '#1e3a8a',
      '#fef3c7',
      '#60a5fa'
    );
    messSign.position.set(48, 5.2, 20.8);
    messSign.rotation.y = Math.PI;
    this.root.add(messSign);

    // Kazla & Talaimari roadside shops & tea stalls
    const shopSign1 = createSignBoard(
      this.textures,
      'কাজলা ও তালাইমারী',
      'KAZLA · TALAIMARI',
      6.4,
      1.5,
      '#14532d',
      '#fef3c7',
      '#facc15'
    );
    shopSign1.position.set(106, 4.2, -13);
    this.root.add(shopSign1);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 4.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x334155 })
    );
    pole.position.set(106, 2.1, -13);
    this.root.add(pole);

    // Roadside book & photocopy shop
    const shopBox = new THREE.Mesh(
      new THREE.BoxGeometry(10, 4.2, 7),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 })
    );
    shopBox.position.set(114, 2.1, 18);
    shopBox.castShadow = true;
    this.root.add(shopBox);
    this.addCollider(114, 18, 10, 7);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(10.6, 0.25, 2.6),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 })
    );
    awning.position.set(114, 3.2, 13.8);
    awning.rotation.x = -0.25;
    this.root.add(awning);
  }

  private buildZeroPoint() {
    // Central traffic island roundabout at (0, 0)
    const curb = new THREE.Mesh(
      new THREE.CylinderGeometry(5.8, 6.2, 0.45, 24),
      new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.85 })
    );
    curb.position.set(0, 0.22, 0);
    curb.receiveShadow = true;
    this.root.add(curb);

    const garden = new THREE.Mesh(
      new THREE.CylinderGeometry(5.1, 5.1, 0.5, 24),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.9 })
    );
    garden.position.set(0, 0.25, 0);
    this.root.add(garden);

    // Iconic stylized Zero Point monument pedestal & golden globe
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.8, 4.2, 8),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
    );
    ped.position.set(0, 2.3, 0);
    ped.castShadow = true;
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(1.35, 16, 16),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        metalness: 0.75,
        roughness: 0.22,
        emissive: 0xd97706,
        emissiveIntensity: 0.25,
      })
    );
    globe.position.set(0, 5.5, 0);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.05, 0.12, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0x0f766e, metalness: 0.6, roughness: 0.3 })
    );
    ring.position.set(0, 5.5, 0);
    ring.rotation.x = 0.55;
    this.root.add(ped, globe, ring);
    this.addCollider(0, 0, 4, 4);

    // Zero Point Signage
    const zpSign = createSignBoard(
      this.textures,
      'জিরো পয়েন্ট',
      'ZERO POINT · RAJSHAHI',
      7.2,
      1.7,
      '#9a3412',
      '#fef3c7',
      '#facc15'
    );
    zpSign.position.set(16, 4.4, -14);
    this.root.add(zpSign);
    this.root.add(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 4.4, 8),
        new THREE.MeshStandardMaterial({ color: 0x334155 })
      ).translateX(16).translateY(2.2).translateZ(-14)
    );

    // Surrounding city commercial corners
    const corners: [number, number, string, number][] = [
      [22, -22, '#fef2f2', 14],
      [-22, -22, '#eff6ff', 14],
      [22, 24, '#f0fdf4', 12],
      [-22, 24, '#fffbeb', 12],
    ];
    corners.forEach(([cx, cz, wall, h]) => {
      const mat = new THREE.MeshStandardMaterial({
        map: this.textures.getBuildingFacadeTexture(wall, '#334155', 4, 3),
        roughness: 0.72,
      });
      const b = new THREE.Mesh(new THREE.BoxGeometry(16, h, 14), mat);
      b.position.set(cx, h / 2, cz);
      b.castShadow = true;
      b.receiveShadow = true;
      this.root.add(b);
      this.addCollider(cx, cz, 16, 14);
    });
  }

  private buildShahebBazar() {
    const shops: { x: number; z: number; color: number; awning: number; title: string; sub: string }[] = [
      { x: -46, z: -16, color: 0xfce7f3, awning: 0xdb2777, title: 'রেশম ঘর', sub: 'RAJSHAHI SILK HOUSE' },
      { x: -64, z: -16, color: 0xfef3c7, awning: 0xd97706, title: 'মিষ্টান্ন ভান্ডার', sub: 'TRADITIONAL SWEETS' },
      { x: -46, z: 18, color: 0xecfdf5, awning: 0x16a34a, title: 'আম বাজার', sub: 'FRESH MANGO MARKET' },
      { x: -64, z: 18, color: 0xe0f2fe, awning: 0x0284c7, title: 'সাহেব বাজার', sub: 'SHAHEB BAZAR' },
    ];
    shops.forEach((s) => {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(14, 7.2, 10),
        new THREE.MeshStandardMaterial({ color: s.color, roughness: 0.78 })
      );
      box.position.set(s.x, 3.6, s.z);
      box.castShadow = true;
      this.root.add(box);
      this.addCollider(s.x, s.z, 14, 10);

      const frontDir = s.z < 0 ? 1 : -1;
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(14.4, 0.25, 3.4),
        new THREE.MeshStandardMaterial({ color: s.awning, roughness: 0.6 })
      );
      awning.position.set(s.x, 3.4, s.z + frontDir * 6.2);
      awning.rotation.x = frontDir * 0.24;
      this.root.add(awning);

      const sign = createSignBoard(
        this.textures,
        s.title,
        s.sub,
        10.5,
        2.0,
        '#1f2937',
        '#fef3c7',
        '#facc15'
      );
      sign.position.set(s.x, 5.4, s.z + frontDir * 5.2);
      if (frontDir < 0) sign.rotation.y = Math.PI;
      this.root.add(sign);
    });
  }

  private buildRajshahiCollege() {
    // Landscaped front lawn
    const lawn = new THREE.Mesh(
      new THREE.PlaneGeometry(54, 48),
      new THREE.MeshStandardMaterial({
        map: this.textures.getCampusLawnTexture(),
        roughness: 0.92,
      })
    );
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(-60, 0.04, -62);
    this.root.add(lawn);

    // Iconic red-terracotta brick historic hall
    const brickMat = new THREE.MeshStandardMaterial({
      map: this.textures.getTerracottaBrick(),
      roughness: 0.78,
    });
    const whiteTrim = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.6 });

    const hall = new THREE.Mesh(new THREE.BoxGeometry(36, 11, 14), brickMat);
    hall.position.set(-60, 5.5, -70);
    hall.castShadow = true;
    this.root.add(hall);
    this.addCollider(-60, -70, 36, 14);

    // Colonial white colonnade pillars along front veranda
    for (let x = -74; x <= -46; x += 5.6) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 10.5, 10), whiteTrim);
      col.position.set(x, 5.25, -62.2);
      col.castShadow = true;
      this.root.add(col);
    }

    // Roof cornice & central cupola dome
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(37.6, 0.9, 15.6), whiteTrim);
    cornice.position.set(-60, 11.2, -70);
    this.root.add(cornice);

    const cupolaBase = new THREE.Mesh(new THREE.BoxGeometry(6.5, 3.6, 6.5), brickMat);
    cupolaBase.position.set(-60, 13.2, -70);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      whiteTrim
    );
    dome.position.set(-60, 15, -70);
    this.root.add(cupolaBase, dome);

    const rcSign = createSignBoard(
      this.textures,
      'রাজশাহী কলেজ',
      'RAJSHAHI COLLEGE · EST. 1873',
      11.5,
      2.1,
      '#7f1d1d',
      '#fef3c7',
      '#fbbf24'
    );
    rcSign.position.set(-60, 8.2, -61.8);
    this.root.add(rcSign);

    [
      [-78, -50],
      [-42, -50],
    ].forEach(([tx, tz]) => {
      const t = createMangoTree(false, 1.15);
      t.position.set(tx, 0, tz);
      this.root.add(t);
    });
  }

  private buildRailwayStation() {
    // Concrete Station Platform (Z: -102..-92)
    const platMat = new THREE.MeshStandardMaterial({
      map: this.textures.getSidewalkTexture(),
      roughness: 0.85,
    });
    const platform = new THREE.Mesh(new THREE.BoxGeometry(74, 0.65, 11), platMat);
    platform.position.set(4, 0.32, -96);
    platform.receiveShadow = true;
    this.root.add(platform);

    // Yellow safety strip along platform edge
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(74, 0.08, 0.6),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 })
    );
    strip.position.set(4, 0.66, -100.8);
    this.root.add(strip);

    // Station canopy roof
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(66, 0.5, 9),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.5, metalness: 0.35 })
    );
    canopy.position.set(4, 5.8, -96);
    canopy.castShadow = true;
    this.root.add(canopy);
    for (let x = -24; x <= 32; x += 14) {
      const p = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 5.8, 8),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7 })
      );
      p.position.set(x, 2.9, -96);
      this.root.add(p);
    }

    const stSign = createSignBoard(
      this.textures,
      'রাজশাহী রেলওয়ে স্টেশন',
      'RAJSHAHI RAILWAY STATION',
      13.2,
      2.3,
      '#1e1b4b',
      '#fef08a',
      '#60a5fa'
    );
    stSign.position.set(4, 6.2, -91.2);
    this.root.add(stSign);

    // Steel Railway Tracks running East-West at Z = -106
    const railMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85, roughness: 0.35 });
    [-105.2, -107.2].forEach((rz) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(200, 0.22, 0.24), railMat);
      rail.position.set(4, 0.14, rz);
      this.root.add(rail);
    });

    // Stylized Bangladesh Railway Train (Silk City Express!)
    const loco = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 3.8, 3.2),
      new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.4, roughness: 0.35 })
    );
    loco.position.set(-20, 2.2, -106.2);
    loco.castShadow = true;
    this.root.add(loco);
    const locoStripe = new THREE.Mesh(
      new THREE.BoxGeometry(10.6, 0.6, 3.26),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.4 })
    );
    locoStripe.position.set(-20, 2.0, -106.2);
    this.root.add(locoStripe);
    const headlamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfef08a, emissiveIntensity: 1 })
    );
    headlamp.position.set(-25.3, 2.6, -106.2);
    this.root.add(headlamp);

    for (let i = 0; i < 3; i++) {
      const cx = -5 + i * 14.5;
      const coach = new THREE.Mesh(
        new THREE.BoxGeometry(13.2, 3.5, 3.1),
        new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.45, metalness: 0.3 })
      );
      coach.position.set(cx, 2.05, -106.2);
      coach.castShadow = true;
      const redBand = new THREE.Mesh(
        new THREE.BoxGeometry(13.25, 0.72, 3.16),
        new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4 })
      );
      redBand.position.set(cx, 1.9, -106.2);
      const winBand = new THREE.Mesh(
        new THREE.BoxGeometry(12, 0.8, 3.18),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.6 })
      );
      winBand.position.set(cx, 2.75, -106.2);
      this.root.add(coach, redBand, winBand);
    }
    this.addCollider(4, -106.2, 60, 3.8);
  }

  private buildRajshahiUniversity() {
    // Expansive green RU boulevard (X: 145..200, Z: -20..50)
    const lawn = new THREE.Mesh(
      new THREE.PlaneGeometry(58, 70),
      new THREE.MeshStandardMaterial({
        map: this.textures.getCampusLawnTexture(),
        roughness: 0.92,
      })
    );
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(172, 0.04, 18);
    this.root.add(lawn);

    // Stylized Kazla-inspired Curved Gate Arch
    const archMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.55 });
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(8.5, 0.95, 10, 24, Math.PI),
      archMat
    );
    arch.position.set(148, 0, 18);
    arch.rotation.y = Math.PI / 2;
    arch.castShadow = true;
    this.root.add(arch);

    const ruSign = createSignBoard(
      this.textures,
      'রাজশাহী বিশ্ববিদ্যালয়',
      'RAJSHAHI UNIVERSITY',
      11.2,
      2.0,
      '#064e3b',
      '#fef3c7',
      '#4ade80'
    );
    ruSign.position.set(148, 9.6, 18);
    ruSign.rotation.y = -Math.PI / 2;
    this.root.add(ruSign);

    // Shahid Minar inspired white monument on RU lawn
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(8, 0.6, 6), new THREE.MeshStandardMaterial({ color: 0xb91c1c }));
    base.position.set(178, 0.3, 18);
    const sunRed = new THREE.Mesh(
      new THREE.CircleGeometry(1.9, 20),
      new THREE.MeshBasicMaterial({ color: 0xdc2626, side: THREE.DoubleSide })
    );
    sunRed.position.set(179.2, 3.6, 18);
    sunRed.rotation.y = -Math.PI / 2;
    [-2.1, -0.7, 0.7, 2.1].forEach((oz, idx) => {
      const h = idx === 1 || idx === 2 ? 6.4 : 4.8;
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.42, h, 0.55), whiteMat);
      col.position.set(178, h / 2 + 0.6, 18 + oz);
      col.castShadow = true;
      this.root.add(col);
    });
    this.root.add(base, sunRed);

    // Tree-lined Motihar boulevard feel
    for (let z = -4; z <= 42; z += 14) {
      const tL = createMangoTree(false, 1.15);
      tL.position.set(158, 0, z);
      const tR = createPalmTree(1.0);
      tR.position.set(188, 0, z);
      this.root.add(tL, tR);
    }
  }

  private buildCentralParkAndZoo() {
    const lawn = new THREE.Mesh(
      new THREE.PlaneGeometry(66, 62),
      new THREE.MeshStandardMaterial({
        map: this.textures.getCampusLawnTexture(),
        roughness: 0.92,
      })
    );
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(-102, 0.04, 74);
    this.root.add(lawn);

    // Serene park pond
    const pond = new THREE.Mesh(
      new THREE.CircleGeometry(11, 24),
      new THREE.MeshStandardMaterial({ color: 0x0e7490, roughness: 0.14, metalness: 0.4 })
    );
    pond.rotation.x = -Math.PI / 2;
    pond.position.set(-112, 0.08, 76);
    this.root.add(pond);

    // Gazebo pavilion
    const gazRoof = new THREE.Mesh(
      new THREE.ConeGeometry(5.2, 3.0, 6),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.6 })
    );
    gazRoof.position.set(-92, 5.2, 74);
    gazRoof.castShadow = true;
    const gazBase = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.6, 0.5, 6),
      new THREE.MeshStandardMaterial({ color: 0xe5e7eb })
    );
    gazBase.position.set(-92, 0.25, 74);
    this.root.add(gazRoof, gazBase);

    const parkSign = createSignBoard(
      this.textures,
      'কেন্দ্রীয় উদ্যান ও চিড়িয়াখানা',
      'CENTRAL PARK & ZOO',
      10.8,
      2.0,
      '#065f46',
      '#fef3c7',
      '#34d399'
    );
    parkSign.position.set(-76, 4.2, 62);
    parkSign.rotation.y = Math.PI / 2;
    this.root.add(parkSign);

    // Stylized Deer Enclosure figures
    const deerMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 });
    [
      [-86, 86],
      [-91, 89],
      [-83, 91],
    ].forEach(([dx, dz]) => {
      const deer = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.5, 1.2), deerMat);
      body.position.y = 0.85;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.44), deerMat);
      head.position.set(0, 1.35, 0.6);
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.5, 0.22), deerMat);
      neck.position.set(0, 1.15, 0.45);
      deer.add(body, neck, head);
      deer.position.set(dx, 0, dz);
      deer.rotation.y = Math.random() * Math.PI * 2;
      this.root.add(deer);
    });

    for (let i = 0; i < 8; i++) {
      const t = createMangoTree(false, 1.1 + (i % 2) * 0.15);
      t.position.set(-124 + (i % 4) * 14, 0, 52 + Math.floor(i / 4) * 44);
      this.root.add(t);
    }
  }

  private buildMangoOrchard() {
    // Rich orchard soil patch
    const orchardGround = new THREE.Mesh(
      new THREE.PlaneGeometry(68, 60),
      new THREE.MeshStandardMaterial({ color: 0x456c32, roughness: 0.96 })
    );
    orchardGround.rotation.x = -Math.PI / 2;
    orchardGround.position.set(88, 0.03, 76);
    this.root.add(orchardGround);

    const orchSign = createSignBoard(
      this.textures,
      'হিমসাগর আম বাগান',
      'HIMSAGAR MANGO ORCHARD',
      10.5,
      2.0,
      '#3f6212',
      '#fef08a',
      '#facc15'
    );
    orchSign.position.set(84, 4.2, 48);
    orchSign.rotation.y = Math.PI;
    this.root.add(orchSign);

    // Dense rows of mango trees loaded with yellow ripe mangoes
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const tx = 66 + c * 15;
        const tz = 56 + r * 14;
        const tree = createMangoTree(true, 1.0 + ((r + c) % 3) * 0.12);
        tree.position.set(tx, 0, tz);
        this.root.add(tree);
        this.addCollider(tx, tz, 1.3, 1.3);
      }
    }

    // Bamboo caretaker hut
    const hut = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 3.0, 4.2),
      new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.92 })
    );
    hut.position.set(60, 1.5, 62);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(4.6, 2.2, 4),
      new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.95 })
    );
    roof.position.set(60, 4.0, 62);
    roof.rotation.y = Math.PI / 4;
    this.root.add(hut, roof);
    this.addCollider(60, 62, 5.5, 4.2);
  }

  private buildNaturalHorizonFoliage() {
    // Scatter lush palm and tropical trees around the outer edges for natural horizon framing
    const coords: [number, number][] = [];
    for (let x = -180; x <= 230; x += 28) {
      coords.push([x, -142]);
    }
    for (let z = -120; z <= 100; z += 28) {
      coords.push([-178, z]);
      coords.push([222, z]);
    }
    coords.forEach(([tx, tz], i) => {
      const tree = i % 3 === 0 ? createPalmTree(1.25) : createMangoTree(false, 1.35);
      tree.position.set(tx + (i % 5) * 2, 0, tz);
      this.root.add(tree);
    });
  }

  private spawnTraffic() {
    const configs: {
      make: () => THREE.Group;
      axis: 'x' | 'z';
      dir: 1 | -1;
      lanePos: number;
      start: number;
      speed: number;
    }[] = [
      // East-West highway traffic
      { make: () => createRickshaw(this.textures), axis: 'x', dir: -1, lanePos: -3.4, start: 110, speed: 5.8 },
      { make: () => createRickshaw(this.textures), axis: 'x', dir: 1, lanePos: 3.4, start: -40, speed: 5.5 },
      { make: () => createCNG(), axis: 'x', dir: -1, lanePos: -3.4, start: 20, speed: 9.8 },
      { make: () => createCNG(), axis: 'x', dir: 1, lanePos: 3.4, start: 70, speed: 9.2 },
      { make: () => createCityBus(0x1d4ed8), axis: 'x', dir: -1, lanePos: -3.4, start: 145, speed: 8.2 },
      { make: () => createCityBus(0xb91c1c), axis: 'x', dir: 1, lanePos: 3.4, start: -100, speed: 8.0 },
      { make: () => createCar(0xf8fafc), axis: 'x', dir: -1, lanePos: -3.4, start: -65, speed: 12.2 },
      { make: () => createMotorcycle(), axis: 'x', dir: 1, lanePos: 3.4, start: 12, speed: 13.5 },
      // North-South Central Avenue traffic
      { make: () => createCNG(), axis: 'z', dir: 1, lanePos: -2.8, start: -60, speed: 8.8 },
      { make: () => createRickshaw(this.textures), axis: 'z', dir: -1, lanePos: 2.8, start: 85, speed: 5.6 },
      { make: () => createCar(0x0284c7), axis: 'z', dir: 1, lanePos: -2.8, start: 30, speed: 10.5 },
      { make: () => createMotorcycle(), axis: 'z', dir: -1, lanePos: 2.8, start: 20, speed: 12.2 },
    ];

    configs.forEach((c) => {
      const mesh = c.make();
      if (c.axis === 'x') {
        mesh.position.set(c.start, 0, c.lanePos);
        mesh.rotation.y = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        mesh.position.set(c.lanePos, 0, c.start);
        mesh.rotation.y = c.dir > 0 ? 0 : Math.PI;
      }
      this.root.add(mesh);
      this.traffic.push({
        mesh,
        axis: c.axis,
        dir: c.dir,
        lanePos: c.lanePos,
        speed: c.speed,
        min: c.axis === 'x' ? -155 : -82,
        max: c.axis === 'x' ? 185 : 104,
      });
    });
  }

  private spawnBoats() {
    for (let i = 0; i < 6; i++) {
      const boat = createCountryBoat();
      const bx = -110 + i * 44;
      const bz = 148 + (i % 3) * 24;
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      boat.position.set(bx, -0.25, bz);
      boat.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      this.root.add(boat);
      this.boats.push({
        mesh: boat,
        baseX: bx,
        baseZ: bz,
        speed: 2.2 + (i % 3) * 0.8,
        dir,
        phase: i * 1.3,
      });
    }
  }

  private spawnCollectibleMangoes() {
    for (const pt of MANGO_SPAWN_POINTS) {
      const mesh = createCollectibleMango();
      mesh.position.set(pt.x, 0, pt.z);
      this.root.add(mesh);
      this.mangoes.push({ id: pt.id, x: pt.x, z: pt.z, mesh, collected: false });
    }
  }

  private buildRainSystem() {
    const count = 900;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 90;
      positions[i * 3 + 1] = Math.random() * 34;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xcbe8ff,
      size: 0.24,
      transparent: true,
      opacity: 0.65,
    });
    this.rainPoints = new THREE.Points(geo, mat);
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);
  }

  syncCollectedMangoes(ids: string[]) {
    const set = new Set(ids);
    for (const m of this.mangoes) {
      m.collected = set.has(m.id);
      m.mesh.visible = !m.collected;
    }
  }

  markMangoCollected(id: string) {
    const m = this.mangoes.find((x) => x.id === id);
    if (m) {
      m.collected = true;
      m.mesh.visible = false;
    }
  }

  findNearestMango(x: number, z: number, maxDist = 3.2): { id: string; x: number; z: number } | null {
    let best: MangoPickup | null = null;
    let bestSq = maxDist * maxDist;
    for (const m of this.mangoes) {
      if (m.collected) continue;
      const dx = m.x - x;
      const dz = m.z - z;
      const sq = dx * dx + dz * dz;
      if (sq < bestSq) {
        bestSq = sq;
        best = m;
      }
    }
    return best ? { id: best.id, x: best.x, z: best.z } : null;
  }

  getUncollectedMangoes(): { x: number; z: number }[] {
    return this.mangoes.filter((m) => !m.collected).map((m) => ({ x: m.x, z: m.z }));
  }

  setMissionBeacon(x: number, z: number, visible: boolean) {
    this.beacon.visible = visible;
    this.beacon.position.set(x, 0, z);
  }

  update(
    dt: number,
    elapsed: number,
    timeOfDay: number,
    weather: WeatherType,
    playerX: number,
    playerZ: number
  ) {
    // Animate moving traffic smoothly (avoiding direct player stand-spot slightly)
    for (const agent of this.traffic) {
      if (agent.axis === 'x') {
        agent.mesh.position.x += agent.speed * agent.dir * dt;
        if (agent.dir > 0 && agent.mesh.position.x > agent.max) agent.mesh.position.x = agent.min;
        if (agent.dir < 0 && agent.mesh.position.x < agent.min) agent.mesh.position.x = agent.max;
      } else {
        agent.mesh.position.z += agent.speed * agent.dir * dt;
        if (agent.dir > 0 && agent.mesh.position.z > agent.max) agent.mesh.position.z = agent.min;
        if (agent.dir < 0 && agent.mesh.position.z < agent.min) agent.mesh.position.z = agent.max;
      }
    }

    // Animate Padma wooden boats gently gliding & bobbing
    for (const b of this.boats) {
      b.mesh.position.x += b.speed * b.dir * dt;
      if (b.dir > 0 && b.mesh.position.x > 165) b.mesh.position.x = -165;
      if (b.dir < 0 && b.mesh.position.x < -165) b.mesh.position.x = 165;
      b.mesh.position.y = -0.25 + Math.sin(elapsed * 1.6 + b.phase) * 0.12;
      b.mesh.rotation.z = Math.sin(elapsed * 1.1 + b.phase) * 0.04;
    }

    // Animate shimmering river water UV scroll
    if (this.waterTex) {
      this.waterTex.offset.x = (elapsed * 0.015) % 1;
      this.waterTex.offset.y = Math.sin(elapsed * 0.3) * 0.02;
    }

    // Spin & bob collectible mangoes
    for (const m of this.mangoes) {
      if (m.collected) continue;
      m.mesh.rotation.y = elapsed * 1.8;
      m.mesh.children[0].position.y = 1.05 + Math.sin(elapsed * 3.1 + m.x) * 0.18;
    }

    // Spin Robotics Society prototype rover sensor mast!
    if (this.roverProto) {
      this.roverProto.rotation.y = Math.sin(elapsed * 0.9) * 0.35;
    }

    // Spin mission beacon diamond
    if (this.beacon.visible) {
      const diamond = this.beacon.getObjectByName('beacon_diamond');
      if (diamond) {
        diamond.rotation.y = elapsed * 2.1;
        diamond.position.y = 3.2 + Math.sin(elapsed * 2.8) * 0.45;
      }
    }

    // Update weather rain particles centered around player
    this.rainPoints.visible = weather === 'rain';
    if (weather === 'rain') {
      this.rainPoints.position.set(playerX, 0, playerZ);
      const posAttr = this.rainPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i) - 34 * dt;
        if (y < 0) y = 34;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
    }

    // Dynamic Day / Night Cycle Lighting & Horizon Fog
    this.applyAtmosphere(timeOfDay, weather, elapsed);
  }

  private applyAtmosphere(hour: number, weather: WeatherType, elapsed: number) {
    // Normalize solar elevation from 6:00 (sunrise) to 18:30 (sunset)
    const sunProgress = (hour - 6) / 12.5;
    const isDay = hour >= 5.5 && hour <= 19.2;
    const elev = isDay ? Math.sin(Math.max(0, Math.min(1, sunProgress)) * Math.PI) : -0.3;

    const skyColor = new THREE.Color();
    const sunColor = new THREE.Color();
    const fogColor = new THREE.Color();

    if (hour >= 17.0 && hour <= 19.2) {
      // Golden Padma Sunset!
      const t = (hour - 17.0) / 2.2;
      skyColor.setHex(0x8ecae6).lerp(new THREE.Color(0xf97316), Math.sin(t * Math.PI));
      skyColor.lerp(new THREE.Color(0x1e293b), Math.max(0, t - 0.65) * 2.5);
      sunColor.setHex(0xffb703).lerp(new THREE.Color(0xfb7185), t * 0.5);
      this.sunLight.intensity = 1.65 - t * 0.9;
      this.hemiLight.intensity = 0.62 - t * 0.28;
    } else if (hour >= 5.5 && hour < 7.8) {
      // Warm Bengali Morning
      const t = (hour - 5.5) / 2.3;
      skyColor.setHex(0xfde68a).lerp(new THREE.Color(0x7cc4f0), t);
      sunColor.setHex(0xffe4b5);
      this.sunLight.intensity = 1.0 + t * 0.9;
      this.hemiLight.intensity = 0.5 + t * 0.25;
    } else if (isDay) {
      // Crisp Sunny Day
      skyColor.setHex(0x76c0ec);
      sunColor.setHex(0xfff4d6);
      this.sunLight.intensity = 1.85;
      this.hemiLight.intensity = 0.78;
    } else {
      // Peaceful Starry Rajshahi Night
      skyColor.setHex(0x0f1d32);
      sunColor.setHex(0x93c5fd);
      this.sunLight.intensity = 0.42;
      this.hemiLight.intensity = 0.34;
    }

    if (weather === 'rain') {
      skyColor.lerp(new THREE.Color(0x475569), 0.55);
      this.sunLight.intensity *= 0.65;
    } else if (weather === 'haze') {
      skyColor.lerp(new THREE.Color(0xf5c890), 0.3);
    }

    fogColor.copy(skyColor);
    this.scene.background = skyColor;
    if (this.scene.fog) {
      (this.scene.fog as THREE.FogExp2).color.copy(fogColor);
      (this.scene.fog as THREE.FogExp2).density =
        weather === 'rain' ? 0.0068 : weather === 'haze' ? 0.0052 : 0.0032;
    }

    this.sunLight.color.copy(sunColor);
    const sunAngle = sunProgress * Math.PI;
    this.sunLight.position.set(
      Math.cos(sunAngle) * 110,
      Math.max(22, elev * 115),
      95
    );

    // Position golden sun disc dramatically over the Padma River at sunset
    this.sunDisc.visible = isDay && weather !== 'rain';
    this.sunDisc.position.set(0, Math.max(8, elev * 110), 275);
    (this.sunDisc.material as THREE.MeshBasicMaterial).color.setHex(
      hour >= 16.5 ? 0xfb923c : 0xffe599
    );

    // Illuminate streetlamps & building windows at dusk/night!
    const nightGlow = isDay ? Math.max(0, 1 - elev * 2.5) : 1;
    for (const mat of this.lampBulbMats) {
      mat.emissiveIntensity = 0.1 + nightGlow * 1.8;
    }
    for (const mat of this.nightWindowMats) {
      mat.emissiveIntensity = 0.08 + nightGlow * 0.7;
    }
    this.sunsetLanternMat.emissiveIntensity = 0.75 + Math.sin(elapsed * 2.5) * 0.25;
  }

  dispose() {
    this.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
        else m.material.dispose();
      }
    });
    this.rainPoints.geometry.dispose();
    (this.rainPoints.material as THREE.Material).dispose();
  }
}
