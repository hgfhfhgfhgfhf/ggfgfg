import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import * as Tone from 'tone';
import { Body, Sphere, Vec3, World } from 'cannon-es';

const WORLD_SIZE = 520;

type StatBlock = {
  health: number;
  hunger: number;
  thirst: number;
  sanity: number;
  stamina: number;
  fatigue: number;
  temperature: number;
  infection: number;
};

type InventoryItem = {
  id: string;
  name: string;
  quantity: number;
  weight: number;
  type: string;
};

type Quest = {
  id: string;
  title: string;
  description: string;
  progress: string;
};

type LogEntry = {
  id: string;
  text: string;
  time: string;
};

type ZoneInfo = {
  name: string;
  threat: string;
  temperature: number;
  color: string;
};

type Recipe = {
  id: string;
  name: string;
  description: string;
  ingredients: { id: string; qty: number }[];
  result: { id: string; qty: number };
};

type WeatherState = {
  name: string;
  visibility: number;
  fogDensity: number;
  description: string;
};

type EnemyType = {
  name: string;
  speed: number;
  aggression: number;
  color: number;
  aura: string;
};

type EnemyUnit = {
  id: string;
  type: EnemyType;
  mesh: THREE.Mesh;
  target: THREE.Vector3;
  patrolRadius: number;
};

const enemyTypes: EnemyType[] = [
  { name: 'Мутант-брют', speed: 2.4, aggression: 0.8, color: 0x8c3b3b, aura: 'Громкий, атакует в лоб' },
  { name: 'Мутант-сталкер', speed: 3.2, aggression: 0.6, color: 0x586e55, aura: 'Скрытный охотник' },
  { name: 'Мутант-кроулер', speed: 2.8, aggression: 0.7, color: 0x4b4054, aura: 'Передвигается низко, слышит шаги' },
  { name: 'Призрак-смотритель', speed: 2.1, aggression: 0.9, color: 0x5a7aa3, aura: 'Появляется у реликвий' },
  { name: 'Культист', speed: 3.0, aggression: 0.5, color: 0x928b7b, aura: 'Двигается от группы' },
];

const zones: ZoneInfo[] = [
  { name: 'Шёпотные сосны', threat: 'Средняя', temperature: 7, color: '#4f6b52' },
  { name: 'Пепельные руины', threat: 'Высокая', temperature: 12, color: '#6b5b53' },
  { name: 'Затопленная топь', threat: 'Высокая', temperature: 4, color: '#425a5a' },
  { name: 'Разбитые лаборатории', threat: 'Критическая', temperature: 9, color: '#56617a' },
  { name: 'Обсидиановые пещеры', threat: 'Критическая', temperature: 2, color: '#2f2b40' },
  { name: 'Прибрежный хребет', threat: 'Низкая', temperature: 10, color: '#5e6c7a' },
];

const weatherPresets: WeatherState[] = [
  { name: 'Туман', visibility: 0.65, fogDensity: 0.02, description: 'Звук поглощается густой пеленой.' },
  { name: 'Дождь', visibility: 0.7, fogDensity: 0.015, description: 'Капли сбивают следы и усиливают холод.' },
  { name: 'Штиль', visibility: 1, fogDensity: 0.01, description: 'Тихая ночь, слышны шаги.' },
  { name: 'Гроза', visibility: 0.6, fogDensity: 0.025, description: 'Вспышки молний вырывают силуэты из темноты.' },
];

const baseInventory: InventoryItem[] = [
  { id: 'fiber', name: 'Волокна', quantity: 8, weight: 0.2, type: 'Материал' },
  { id: 'scrap', name: 'Металлолом', quantity: 6, weight: 0.5, type: 'Материал' },
  { id: 'herb', name: 'Лечебные травы', quantity: 4, weight: 0.1, type: 'Медицина' },
  { id: 'battery', name: 'Батарея', quantity: 2, weight: 0.3, type: 'Электроника' },
  { id: 'flare', name: 'Сигнальный факел', quantity: 3, weight: 0.4, type: 'Инструменты' },
  { id: 'water', name: 'Фильтрованная вода', quantity: 2, weight: 0.6, type: 'Пища' },
  { id: 'meat', name: 'Сухой паёк', quantity: 1, weight: 0.7, type: 'Пища' },
  { id: 'notes', name: 'Дневник техника', quantity: 1, weight: 0.2, type: 'Сюжет' },
  { id: 'circuit', name: 'Чип питания', quantity: 1, weight: 0.2, type: 'Электроника' },
];

const recipes: Recipe[] = [
  {
    id: 'medkit',
    name: 'Полевой набор',
    description: 'Снимает инфекцию и возвращает 15 здоровья.',
    ingredients: [
      { id: 'herb', qty: 2 },
      { id: 'fiber', qty: 2 },
    ],
    result: { id: 'medkit', qty: 1 },
  },
  {
    id: 'torch',
    name: 'Электрофакел',
    description: 'Повышает видимость ночью и снижает страх.',
    ingredients: [
      { id: 'battery', qty: 1 },
      { id: 'scrap', qty: 2 },
    ],
    result: { id: 'torch', qty: 1 },
  },
  {
    id: 'trap',
    name: 'Капкан',
    description: 'Замедляет мутантов и делает шум.',
    ingredients: [
      { id: 'scrap', qty: 3 },
      { id: 'fiber', qty: 1 },
    ],
    result: { id: 'trap', qty: 1 },
  },
];

const formatTime = (hour: number) => {
  const normalized = (hour + 24) % 24;
  const h = Math.floor(normalized);
  const m = Math.floor((normalized - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const createNoise = (seed: number) => {
  const hash = (x: number, z: number) => {
    const value = Math.sin(x * 127.1 + z * 311.7 + seed) * 43758.5453;
    return value - Math.floor(value);
  };

  const smooth = (t: number) => t * t * (3 - 2 * t);

  return (x: number, z: number) => {
    const x0 = Math.floor(x);
    const x1 = x0 + 1;
    const z0 = Math.floor(z);
    const z1 = z0 + 1;
    const sx = smooth(x - x0);
    const sz = smooth(z - z0);

    const n00 = hash(x0, z0);
    const n10 = hash(x1, z0);
    const n01 = hash(x0, z1);
    const n11 = hash(x1, z1);

    const ix0 = n00 + (n10 - n00) * sx;
    const ix1 = n01 + (n11 - n01) * sx;

    return ix0 + (ix1 - ix0) * sz;
  };
};

const createHeightFunction = (seed: number) => {
  const noise = createNoise(seed);
  return (x: number, z: number) => {
    const nx = x * 0.02;
    const nz = z * 0.02;
    const base = noise(nx, nz) * 10;
    const detail = noise(nx * 2.5, nz * 2.5) * 3.5;
    return base + detail - 6;
  };
};

export default function GamePage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const minimapRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const toneStartedRef = useRef(false);
  const lastUiUpdateRef = useRef(0);
  const inputRef = useRef({ forward: false, backward: false, left: false, right: false, sprint: false, interact: false });
  const cameraRef = useRef({ yaw: Math.PI / 2, pitch: -0.1, rotating: false, lastX: 0, lastY: 0 });

  const [stats, setStats] = useState<StatBlock>({
    health: 86,
    hunger: 74,
    thirst: 62,
    sanity: 78,
    stamina: 94,
    fatigue: 18,
    temperature: 8,
    infection: 6,
  });
  const [inventory, setInventory] = useState<InventoryItem[]>(baseInventory);
  const [logEntries, setLogEntries] = useState<LogEntry[]>([
    { id: 'log-1', text: 'Очнулся в исследовательском блоке. Все двери заблокированы.', time: '06:42' },
    { id: 'log-2', text: 'В лесу слышны шёпоты. Нужно добыть источник энергии.', time: '07:10' },
  ]);
  const [activeZone, setActiveZone] = useState<ZoneInfo>(zones[0]);
  const [timeOfDay, setTimeOfDay] = useState(6.5);
  const [weather, setWeather] = useState<WeatherState>(weatherPresets[0]);
  const [threatLevel, setThreatLevel] = useState(0.45);
  const [noiseLevel, setNoiseLevel] = useState(0.3);
  const [chapter, setChapter] = useState('Глава I: Пробуждение');

  const statsRef = useRef(stats);
  const timeRef = useRef(timeOfDay);
  const weatherRef = useRef(weather);
  const threatRef = useRef(threatLevel);
  const noiseRef = useRef(noiseLevel);
  const zoneRef = useRef(activeZone);
  const chapterRef = useRef(chapter);

  const quests = useMemo<Quest[]>(
    () => [
      {
        id: 'quest-1',
        title: 'Найти резервный генератор',
        description: 'Станция лишена энергии. Следуйте меткам в лабораториях.',
        progress: '1/3 помещений обыскано',
      },
      {
        id: 'quest-2',
        title: 'Исследовать культовые символы',
        description: 'Соберите записи и идолы для разгадки ритуала.',
        progress: '2/5 артефактов найдено',
      },
      {
        id: 'quest-3',
        title: 'Починить радиовышку',
        description: 'Нужно включить усилитель сигнала.',
        progress: 'Запчастей: 2/4',
      },
    ],
    []
  );

  const totalWeight = useMemo(
    () => inventory.reduce((sum, item) => sum + item.weight * item.quantity, 0),
    [inventory]
  );

  useEffect(() => {
    statsRef.current = stats;
  }, [stats]);

  useEffect(() => {
    timeRef.current = timeOfDay;
  }, [timeOfDay]);

  useEffect(() => {
    weatherRef.current = weather;
  }, [weather]);

  useEffect(() => {
    threatRef.current = threatLevel;
  }, [threatLevel]);

  useEffect(() => {
    noiseRef.current = noiseLevel;
  }, [noiseLevel]);

  useEffect(() => {
    zoneRef.current = activeZone;
  }, [activeZone]);

  useEffect(() => {
    chapterRef.current = chapter;
  }, [chapter]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const scene = new THREE.Scene();
    const seed = 52.7;
    const heightFn = createHeightFunction(seed);

    scene.fog = new THREE.FogExp2(0x050509, weather.fogDensity);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 1000);

    const ambientLight = new THREE.AmbientLight(0x65708b, 0.55);
    scene.add(ambientLight);

    const moonLight = new THREE.DirectionalLight(0xb2d7ff, 0.8);
    moonLight.position.set(60, 120, -40);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.width = 1024;
    moonLight.shadow.mapSize.height = 1024;
    scene.add(moonLight);

    const torchLight = new THREE.PointLight(0xff9d65, 1.2, 80, 2.2);
    torchLight.castShadow = true;
    scene.add(torchLight);

    const terrainGeometry = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, 160, 160);
    const positionAttr = terrainGeometry.attributes.position as THREE.BufferAttribute;
    const colors: number[] = [];

    for (let i = 0; i < positionAttr.count; i += 1) {
      const x = positionAttr.getX(i);
      const z = positionAttr.getY(i);
      const height = heightFn(x, z);
      positionAttr.setZ(i, height);

      const normalizedHeight = (height + 10) / 20;
      const color = new THREE.Color();
      color.setHSL(0.3 + normalizedHeight * 0.1, 0.4, 0.2 + normalizedHeight * 0.25);
      colors.push(color.r, color.g, color.b);
    }
    terrainGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    terrainGeometry.computeVertexNormals();

    const terrainMaterial = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.1,
    });

    const terrainMesh = new THREE.Mesh(terrainGeometry, terrainMaterial);
    terrainMesh.rotation.x = -Math.PI / 2;
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);

    const waterGeometry = new THREE.PlaneGeometry(WORLD_SIZE * 0.6, WORLD_SIZE * 0.6, 1, 1);
    const waterMaterial = new THREE.MeshStandardMaterial({
      color: 0x203044,
      transparent: true,
      opacity: 0.6,
      roughness: 0.5,
      metalness: 0.1,
    });
    const waterMesh = new THREE.Mesh(waterGeometry, waterMaterial);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.set(80, -2.5, -40);
    scene.add(waterMesh);

    const treeGroup = new THREE.Group();
    const treeTrunk = new THREE.CylinderGeometry(0.6, 0.8, 6, 6);
    const treeLeaves = new THREE.ConeGeometry(3, 7, 8);
    const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 0.9 });
    const leavesMaterial = new THREE.MeshStandardMaterial({ color: 0x233a26, roughness: 0.8 });

    for (let i = 0; i < 120; i += 1) {
      const x = (Math.random() - 0.5) * WORLD_SIZE;
      const z = (Math.random() - 0.5) * WORLD_SIZE;
      const height = heightFn(x, z);

      const trunk = new THREE.Mesh(treeTrunk, trunkMaterial);
      const leaves = new THREE.Mesh(treeLeaves, leavesMaterial);
      trunk.position.set(x, height + 3, z);
      leaves.position.set(x, height + 8, z);
      trunk.castShadow = true;
      leaves.castShadow = true;
      treeGroup.add(trunk, leaves);
    }
    scene.add(treeGroup);

    const ruinMaterial = new THREE.MeshStandardMaterial({ color: 0x54545e, roughness: 0.85 });
    const ruinGroup = new THREE.Group();
    for (let i = 0; i < 8; i += 1) {
      const block = new THREE.Mesh(new THREE.BoxGeometry(6, 4, 8), ruinMaterial);
      const x = 60 + Math.random() * 60;
      const z = -40 + Math.random() * 80;
      const y = heightFn(x, z) + 2;
      block.position.set(x, y, z);
      block.rotation.y = Math.random() * Math.PI;
      block.castShadow = true;
      ruinGroup.add(block);
    }
    scene.add(ruinGroup);

    const playerGeometry = new THREE.CapsuleGeometry(1, 2, 6, 12);
    const playerMaterial = new THREE.MeshStandardMaterial({ color: 0x8fc7ff, roughness: 0.4, metalness: 0.1 });
    const playerMesh = new THREE.Mesh(playerGeometry, playerMaterial);
    playerMesh.castShadow = true;
    scene.add(playerMesh);

    const physicsWorld = new World({ gravity: new Vec3(0, -9.82, 0) });
    const playerBody = new Body({
      mass: 1,
      shape: new Sphere(1),
      position: new Vec3(0, 10, 0),
      linearDamping: 0.9,
    });
    physicsWorld.addBody(playerBody);

    const resourceNodes = Array.from({ length: 14 }).map((_, index) => {
      const x = (Math.random() - 0.5) * WORLD_SIZE * 0.7;
      const z = (Math.random() - 0.5) * WORLD_SIZE * 0.7;
      const y = heightFn(x, z) + 1.2;
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.6, 12, 12),
        new THREE.MeshStandardMaterial({ color: 0x86d6d6, emissive: 0x2a5a5a, emissiveIntensity: 0.6 })
      );
      mesh.position.set(x, y, z);
      scene.add(mesh);
      return { id: `resource-${index}`, mesh, type: index % 2 === 0 ? 'scrap' : 'herb' };
    });

    const enemies: EnemyUnit[] = [];
    for (let i = 0; i < 9; i += 1) {
      const type = enemyTypes[i % enemyTypes.length];
      const geometry = new THREE.SphereGeometry(type.name.includes('Призрак') ? 1.5 : 2.2, 16, 16);
      const material = new THREE.MeshStandardMaterial({
        color: type.color,
        transparent: type.name.includes('Призрак'),
        opacity: type.name.includes('Призрак') ? 0.65 : 1,
        emissive: type.name.includes('Призрак') ? 0x36618d : 0x1a0c0c,
        emissiveIntensity: type.name.includes('Призрак') ? 0.5 : 0.2,
      });
      const mesh = new THREE.Mesh(geometry, material);
      const x = (Math.random() - 0.5) * WORLD_SIZE * 0.8;
      const z = (Math.random() - 0.5) * WORLD_SIZE * 0.8;
      const y = heightFn(x, z) + 2;
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      scene.add(mesh);
      enemies.push({
        id: `enemy-${i}`,
        type,
        mesh,
        target: new THREE.Vector3(x + 10, y, z + 10),
        patrolRadius: 20 + Math.random() * 30,
      });
    }

    const ambientSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 2, release: 6 },
    }).toDestination();
    ambientSynth.volume.value = -18;

    const heartbeat = new Tone.MembraneSynth({
      pitchDecay: 0.05,
      octaves: 4,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.01, decay: 0.4, sustain: 0.2, release: 0.8 },
    }).toDestination();
    heartbeat.volume.value = -12;

    const clock = new THREE.Clock();
    let weatherTimer = 0;

    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'KeyW') inputRef.current.forward = true;
      if (event.code === 'KeyS') inputRef.current.backward = true;
      if (event.code === 'KeyA') inputRef.current.left = true;
      if (event.code === 'KeyD') inputRef.current.right = true;
      if (event.code === 'ShiftLeft') inputRef.current.sprint = true;
      if (event.code === 'KeyE') inputRef.current.interact = true;
      if (!toneStartedRef.current) {
        Tone.start();
        ambientSynth.triggerAttack(['C2', 'G2', 'D3']);
        toneStartedRef.current = true;
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'KeyW') inputRef.current.forward = false;
      if (event.code === 'KeyS') inputRef.current.backward = false;
      if (event.code === 'KeyA') inputRef.current.left = false;
      if (event.code === 'KeyD') inputRef.current.right = false;
      if (event.code === 'ShiftLeft') inputRef.current.sprint = false;
      if (event.code === 'KeyE') inputRef.current.interact = false;
    };

    const handleMouseDown = (event: MouseEvent) => {
      cameraRef.current.rotating = true;
      cameraRef.current.lastX = event.clientX;
      cameraRef.current.lastY = event.clientY;
    };

    const handleMouseUp = () => {
      cameraRef.current.rotating = false;
    };

    const handleMouseMove = (event: MouseEvent) => {
      if (!cameraRef.current.rotating) return;
      const deltaX = event.clientX - cameraRef.current.lastX;
      const deltaY = event.clientY - cameraRef.current.lastY;
      cameraRef.current.lastX = event.clientX;
      cameraRef.current.lastY = event.clientY;
      cameraRef.current.yaw -= deltaX * 0.004;
      cameraRef.current.pitch = clamp(cameraRef.current.pitch - deltaY * 0.004, -0.6, 0.25);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('mousemove', handleMouseMove);

    const updateMinimap = (playerPosition: THREE.Vector3) => {
      const canvas = minimapRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const size = canvas.width;
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = 'rgba(7, 10, 20, 0.6)';
      ctx.fillRect(0, 0, size, size);

      zones.forEach((zone, index) => {
        ctx.fillStyle = zone.color;
        const segmentSize = size / zones.length;
        ctx.fillRect(index * segmentSize, 0, segmentSize, size);
      });

      const toMap = (value: number) => ((value / (WORLD_SIZE / 2)) * 0.5 + 0.5) * size;

      ctx.fillStyle = '#e4f1ff';
      ctx.beginPath();
      ctx.arc(toMap(playerPosition.x), toMap(playerPosition.z), 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ff6b6b';
      enemies.forEach((enemy) => {
        ctx.beginPath();
        ctx.arc(toMap(enemy.mesh.position.x), toMap(enemy.mesh.position.z), 3, 0, Math.PI * 2);
        ctx.fill();
      });
    };

    const update = () => {
      const delta = clock.getDelta();
      const input = inputRef.current;
      const { yaw } = cameraRef.current;
      const forward = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
      const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
      const velocity = new THREE.Vector3();

      if (input.forward) velocity.add(forward);
      if (input.backward) velocity.sub(forward);
      if (input.left) velocity.sub(right);
      if (input.right) velocity.add(right);

      const isMoving = velocity.lengthSq() > 0.01;
      const speed = input.sprint ? 9 : 5;
      if (isMoving) {
        velocity.normalize().multiplyScalar(speed);
      }

      playerBody.velocity.x = velocity.x;
      playerBody.velocity.z = velocity.z;
      physicsWorld.step(1 / 60, delta, 3);

      const terrainHeight = heightFn(playerBody.position.x, playerBody.position.z);
      playerBody.position.y = terrainHeight + 3;

      playerMesh.position.set(playerBody.position.x, playerBody.position.y, playerBody.position.z);
      torchLight.position.set(playerMesh.position.x + 2, playerMesh.position.y + 4, playerMesh.position.z + 2);

      const camDistance = 18;
      camera.position.set(
        playerMesh.position.x + Math.sin(yaw) * camDistance,
        playerMesh.position.y + 10 + cameraRef.current.pitch * 8,
        playerMesh.position.z + Math.cos(yaw) * camDistance
      );
      camera.lookAt(playerMesh.position.x, playerMesh.position.y + 2, playerMesh.position.z);

      const updatedTime = (timeRef.current + delta * 0.08) % 24;
      const isNight = updatedTime >= 19 || updatedTime <= 6.2;
      const dayFactor = isNight ? 0.35 : 1;
      ambientLight.intensity = 0.35 + dayFactor * 0.4;
      moonLight.intensity = isNight ? 1.2 : 0.6;

      weatherTimer += delta;
      if (weatherTimer > 40) {
        weatherTimer = 0;
        const nextWeather = weatherPresets[Math.floor(Math.random() * weatherPresets.length)];
        weatherRef.current = nextWeather;
        setWeather(nextWeather);
        scene.fog = new THREE.FogExp2(0x050509, nextWeather.fogDensity);
      }

      let closeThreat = 0;
      enemies.forEach((enemy) => {
        const targetDistance = enemy.mesh.position.distanceTo(enemy.target);
        if (targetDistance < 2) {
          enemy.target.set(
            enemy.mesh.position.x + (Math.random() - 0.5) * enemy.patrolRadius,
            enemy.mesh.position.y,
            enemy.mesh.position.z + (Math.random() - 0.5) * enemy.patrolRadius
          );
        }
        const direction = enemy.target.clone().sub(enemy.mesh.position);
        direction.y = 0;
        const speed = enemy.type.speed * (isNight ? 1.2 : 1);
        if (direction.lengthSq() > 0.05) {
          direction.normalize();
          enemy.mesh.position.add(direction.multiplyScalar(speed * delta));
          enemy.mesh.position.y = heightFn(enemy.mesh.position.x, enemy.mesh.position.z) + 2;
        }

        const distanceToPlayer = enemy.mesh.position.distanceTo(playerMesh.position);
        if (distanceToPlayer < 35) {
          closeThreat = Math.max(closeThreat, 1 - distanceToPlayer / 35);
        }
      });

      const noise = clamp((isMoving ? (input.sprint ? 0.9 : 0.6) : 0.2) + closeThreat * 0.2, 0, 1);
      if (Math.abs(noise - noiseRef.current) > 0.02) {
        noiseRef.current = noise;
        setNoiseLevel(noise);
      }

      const zoneIndex = Math.floor(((playerMesh.position.x + WORLD_SIZE / 2) / WORLD_SIZE) * zones.length);
      const zone = zones[clamp(zoneIndex, 0, zones.length - 1)];
      if (zoneRef.current.name !== zone.name) {
        zoneRef.current = zone;
        setActiveZone(zone);
      }

      const currentStats = statsRef.current;
      const newStats = {
        ...currentStats,
        hunger: clamp(currentStats.hunger - delta * 0.4, 0, 100),
        thirst: clamp(currentStats.thirst - delta * 0.5, 0, 100),
        fatigue: clamp(currentStats.fatigue + delta * (input.sprint ? 0.8 : 0.3), 0, 100),
        stamina: clamp(currentStats.stamina + delta * (input.sprint ? -1.2 : 0.6), 0, 100),
        sanity: clamp(currentStats.sanity - delta * (isNight ? 0.5 : 0.2) - closeThreat * delta * 1.2, 0, 100),
        temperature: clamp(zone.temperature - (isNight ? 2 : 0), -5, 20),
        health: clamp(currentStats.health - (currentStats.hunger < 15 ? delta * 0.4 : 0) - (currentStats.thirst < 15 ? delta * 0.6 : 0), 0, 100),
      };

      statsRef.current = newStats;
      setStats(newStats);
      timeRef.current = updatedTime;
      setTimeOfDay(updatedTime);
      const nextThreat = clamp(closeThreat + (isNight ? 0.3 : 0.1), 0, 1);
      if (Math.abs(nextThreat - threatRef.current) > 0.02) {
        threatRef.current = nextThreat;
        setThreatLevel(nextThreat);
      }

      if (input.interact) {
        const nearbyResourceIndex = resourceNodes.findIndex(
          (node) => node.mesh.position.distanceTo(playerMesh.position) < 5
        );
        if (nearbyResourceIndex >= 0) {
          const node = resourceNodes.splice(nearbyResourceIndex, 1)[0];
          scene.remove(node.mesh);
          setInventory((prev) => {
            const updated = [...prev];
            const existing = updated.find((item) => item.id === node.type);
            if (existing) {
              existing.quantity += 1;
            } else {
              updated.push({
                id: node.type,
                name: node.type === 'scrap' ? 'Металлолом' : 'Травы',
                quantity: 1,
                weight: 0.2,
                type: 'Материал',
              });
            }
            return [...updated];
          });
          setLogEntries((prev) => [
            { id: `log-${Date.now()}`, text: 'Найден ресурс рядом с руинами.', time: formatTime(updatedTime) },
            ...prev.slice(0, 5),
          ]);
          inputRef.current.interact = false;
        }
      }

      if (isNight && closeThreat > 0.45 && Math.random() < 0.02) {
        heartbeat.triggerAttackRelease('C2', '8n');
      }

      updateMinimap(playerMesh.position);
      renderer.render(scene, camera);

      const now = performance.now();
      if (now - lastUiUpdateRef.current > 200) {
        lastUiUpdateRef.current = now;
        const nextChapter = isNight ? 'Глава II: Тени сгущаются' : 'Глава I: Пробуждение';
        if (chapterRef.current !== nextChapter) {
          chapterRef.current = nextChapter;
          setChapter(nextChapter);
        }
      }

      animationRef.current = requestAnimationFrame(update);
    };

    update();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('mousemove', handleMouseMove);
      renderer.dispose();
      scene.clear();
      ambientSynth.dispose();
      heartbeat.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleCraft = (recipe: Recipe) => {
    const hasIngredients = recipe.ingredients.every((ingredient) => {
      const item = inventory.find((inv) => inv.id === ingredient.id);
      return item && item.quantity >= ingredient.qty;
    });

    if (!hasIngredients) return;

    setInventory((prev) => {
      const updated = prev.map((item) => ({ ...item }));
      recipe.ingredients.forEach((ingredient) => {
        const item = updated.find((inv) => inv.id === ingredient.id);
        if (item) item.quantity -= ingredient.qty;
      });
      const result = updated.find((inv) => inv.id === recipe.result.id);
      if (result) {
        result.quantity += recipe.result.qty;
      } else {
        updated.push({
          id: recipe.result.id,
          name: recipe.name,
          quantity: recipe.result.qty,
          weight: 0.4,
          type: 'Крафт',
        });
      }
      return updated.filter((item) => item.quantity > 0);
    });

    setLogEntries((prev) => [
      { id: `log-${Date.now()}`, text: `Создано: ${recipe.name}.`, time: formatTime(timeOfDay) },
      ...prev.slice(0, 5),
    ]);
  };

  return (
    <div className="game-root">
      <div ref={containerRef} className="game-canvas" />
      <div className="fear-overlay" style={{ opacity: clamp(1 - stats.sanity / 100, 0.1, 0.75) }} />
      <div className="damage-overlay" style={{ opacity: clamp((100 - stats.health) / 200, 0, 0.4) }} />

      <div className="hud">
        <div className="hud-top">
          <div className="hud-panel" style={{ flex: 1 }}>
            <h2 className="text-lg">Forgotten Echo</h2>
            <p className="text-sm text-white/70">{chapter}</p>
          </div>
          <div className="hud-panel">
            <div className="flex items-center gap-3 text-sm">
              <span className="badge">День 5</span>
              <span className="badge">{formatTime(timeOfDay)}</span>
              <span className="badge">Погода: {weather.name}</span>
            </div>
            <p className="control-hint mt-2">ЛКМ + движение мыши — камера | WASD — ходьба | Shift — бег | E — подобрать</p>
          </div>
          <div className="hud-panel" style={{ minWidth: 220 }}>
            <h3 className="text-sm">Зона: {activeZone.name}</h3>
            <p className="text-xs text-white/70">Угроза: {activeZone.threat}</p>
            <p className="text-xs text-white/70">Описание: {weather.description}</p>
          </div>
        </div>

        <div className="hud-left">
          <div className="hud-panel">
            <h3 className="text-sm mb-3">Состояние</h3>
            {[
              { label: 'Здоровье', value: stats.health, color: '#ff6b6b' },
              { label: 'Голод', value: stats.hunger, color: '#f2b84b' },
              { label: 'Жажда', value: stats.thirst, color: '#5bc0eb' },
              { label: 'Санитет', value: stats.sanity, color: '#b48ead' },
              { label: 'Выносливость', value: stats.stamina, color: '#9ccc65' },
              { label: 'Усталость', value: 100 - stats.fatigue, color: '#f06292' },
            ].map((stat) => (
              <div key={stat.label} className="mb-3">
                <div className="stat-row">
                  <span>{stat.label}</span>
                  <span>{Math.round(stat.value)}%</span>
                </div>
                <div className="stat-bar">
                  <span style={{ width: `${stat.value}%`, background: stat.color }} />
                </div>
              </div>
            ))}
            <div className="mt-4 text-xs text-white/70">
              Температура тела: {stats.temperature}°C | Инфекция: {stats.infection}%
            </div>
          </div>

          <div className="hud-panel">
            <h3 className="text-sm mb-3">Окружение</h3>
            <div className="mb-3">
              <div className="stat-row">
                <span>Уровень угрозы</span>
                <span>{Math.round(threatLevel * 100)}%</span>
              </div>
              <div className="stat-bar">
                <span style={{ width: `${threatLevel * 100}%`, background: '#f28482' }} />
              </div>
            </div>
            <div className="mb-3">
              <div className="stat-row">
                <span>Шум</span>
                <span>{Math.round(noiseLevel * 100)}%</span>
              </div>
              <div className="stat-bar">
                <span style={{ width: `${noiseLevel * 100}%`, background: '#90caf9' }} />
              </div>
            </div>
            <p className="text-xs text-white/70">Скрытность влияет на реакцию врагов.</p>
          </div>

          <div className="hud-panel">
            <h3 className="text-sm mb-3">Мини-карта</h3>
            <canvas ref={minimapRef} className="minimap" width={180} height={180} />
          </div>
        </div>

        <div className="hud-right">
          <div className="hud-panel">
            <h3 className="text-sm mb-3">Инвентарь</h3>
            <p className="text-xs text-white/70 mb-3">Вес: {totalWeight.toFixed(1)} / 40 кг</p>
            <div className="inventory-grid">
              {inventory.slice(0, 9).map((item) => (
                <div key={item.id} className="inventory-item">
                  <span className="text-white">{item.name}</span>
                  <span className="text-xs text-white/60">{item.type}</span>
                  <span className="text-xs">x{item.quantity}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="hud-panel">
            <h3 className="text-sm mb-3">Быстрые слоты</h3>
            <div className="quick-slots">
              <div className="quick-slot">Факел</div>
              <div className="quick-slot">Нож</div>
              <div className="quick-slot">Ловушка</div>
            </div>
          </div>

          <div className="hud-panel">
            <h3 className="text-sm mb-3">Крафт</h3>
            <div className="recipe-list">
              {recipes.map((recipe) => {
                const canCraft = recipe.ingredients.every((ingredient) => {
                  const item = inventory.find((inv) => inv.id === ingredient.id);
                  return item && item.quantity >= ingredient.qty;
                });
                return (
                  <button
                    key={recipe.id}
                    type="button"
                    className="recipe-button"
                    onClick={() => handleCraft(recipe)}
                    disabled={!canCraft}
                  >
                    <div className="text-left">
                      <div className="font-semibold">{recipe.name}</div>
                      <div className="text-xs text-white/70">{recipe.description}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="hud-bottom">
          <div className="hud-panel">
            <h3 className="text-sm mb-3">Квесты</h3>
            <ul className="quest-list">
              {quests.map((quest) => (
                <li key={quest.id}>
                  <strong>{quest.title}</strong>
                  <span className="text-xs text-white/70">{quest.description}</span>
                  <span className="text-xs text-white/60">{quest.progress}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="hud-panel">
            <h3 className="text-sm mb-3">Дневник</h3>
            <div className="log-list">
              {logEntries.map((entry) => (
                <div key={entry.id}>
                  <div className="text-xs text-white/60">{entry.time}</div>
                  <div>{entry.text}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="hud-panel">
            <h3 className="text-sm mb-3">Подсказки</h3>
            <div className="tip-list">
              <div>Ночью мутанты быстрее и агрессивнее.</div>
              <div>Шум от бега привлекает культистов.</div>
              <div>Санитет влияет на поле зрения и точность ударов.</div>
              <div>Используйте крафт, чтобы открыть новые рецепты.</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
