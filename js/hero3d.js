/* 홈 히어로: 해리코드가 설계한 ClawDock 동글 케이스를 실제 출력용 설계 파일(STL → site/model/clawdock.bin)로 띄운다.
   끌어서 돌리고, '열어 보기'로 상판을 들어 안쪽 구조를 본다. 3D 를 못 쓰면 사진(.h3d-fallback)이 그대로 남는다. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const fig = document.getElementById('hero3d');
const host = fig && fig.querySelector('.h3d-canvas');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BODY_H = 6.65;                     // 케이스 몸통 높이(mm), 설계 README 값

function parse(buf) {
  const dv = new DataView(buf); let o = 0;
  const tag = String.fromCharCode(...new Uint8Array(buf, 0, 4)); o = 4;
  if (tag !== 'HCM1') throw new Error('model format');
  const n = dv.getUint32(o, true); o += 4; const parts = {};
  for (let p = 0; p < n; p++) {
    const len = dv.getUint8(o); o += 1;
    const name = new TextDecoder().decode(new Uint8Array(buf, o, len)); o += len;
    const vc = dv.getUint32(o, true), ic = dv.getUint32(o + 4, true); o += 8;
    const mn = [0, 1, 2].map(i => dv.getFloat32(o + i * 4, true)), mx = [0, 1, 2].map(i => dv.getFloat32(o + 12 + i * 4, true)); o += 24;
    const q = new Int16Array(buf.slice(o, o + vc * 6)); o += vc * 6;
    const pos = new Float32Array(vc * 3);
    for (let i = 0; i < vc * 3; i++) { const a = i % 3; pos[i] = mn[a] + (q[i] + 32767) / 65534 * (mx[a] - mn[a]); }
    if (o % 4) o += 4 - (o % 4);
    const wide = vc > 65535, idx = wide ? new Uint32Array(buf.slice(o, o + ic * 4)) : new Uint16Array(buf.slice(o, o + ic * 2));
    o += ic * (wide ? 4 : 2); if (o % 4) o += 4 - (o % 4);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    const flat = g.toNonIndexed(); flat.computeVertexNormals(); g.dispose();   // 면마다 법선: 출력물처럼 또렷한 모서리
    parts[name] = flat;
  }
  return parts;
}

async function start() {
  if (!host) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return; }
  renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const res = await fetch('model/clawdock.bin'); if (!res.ok) return;
  const parts = parse(await res.arrayBuffer());

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 1, 1000);
  scene.add(new THREE.HemisphereLight('#ffffff', '#8a948f', 1.1));
  const key = new THREE.DirectionalLight('#ffffff', 2.6); key.position.set(30, 60, 40); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40 }); key.shadow.radius = 6;
  const rim = new THREE.DirectionalLight('#E9A04A', 0.9); rim.position.set(-40, 20, -30);
  scene.add(key, rim);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: 0.16 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  const body = new THREE.MeshStandardMaterial({ color: '#2B2F33', roughness: 0.62, metalness: 0.05 });
  const inlayMat = new THREE.MeshStandardMaterial({ color: '#EEF0EC', roughness: 0.45 });
  const mesh = (g, m) => { const x = new THREE.Mesh(g, m); x.castShadow = true; x.receiveShadow = true; return x; };

  // 설계 파일 좌표(Z 위) 그대로 조립: 상판은 출력용으로 뒤집혀 있어 X축으로 180° 돌려 몸통 위에 올린다
  const zUp = new THREE.Group();
  const tray = mesh(parts.tray, body);
  const lid = new THREE.Group(); lid.add(mesh(parts.lid, body), mesh(parts.inlay, inlayMat));
  lid.rotation.x = Math.PI; lid.position.z = BODY_H;
  zUp.add(tray, lid);
  const model = new THREE.Group(); model.add(zUp); zUp.rotation.x = -Math.PI / 2;   // three.js 는 Y 위
  const box = new THREE.Box3().setFromObject(model), c = box.getCenter(new THREE.Vector3());
  model.position.set(-c.x, -box.min.y, -c.z);
  const turn = new THREE.Group(); turn.add(model); turn.rotation.y = -0.6; scene.add(turn);

  cam.position.set(34, 30, 44);
  const controls = new OrbitControls(cam, renderer.domElement);
  controls.target.set(0, 3.5, 0); controls.enableZoom = false; controls.enablePan = false; controls.enableDamping = true;
  controls.minPolarAngle = 0.25; controls.maxPolarAngle = 1.35;
  controls.autoRotate = !reduce; controls.autoRotateSpeed = 1.1;
  controls.addEventListener('start', () => { controls.autoRotate = false; });

  host.appendChild(renderer.domElement);
  const resize = () => { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(host); resize();

  // 열어 보기: 상판을 들어 올린다
  let open = 0, target = 0;
  const btn = fig.querySelector('.h3d-open');
  btn.hidden = false;
  btn.addEventListener('click', () => { target = target ? 0 : 1; btn.textContent = target ? '닫기' : '열어 보기'; btn.setAttribute('aria-pressed', target ? 'true' : 'false'); });

  let visible = true, raf = 0;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible && !raf) loop(); }).observe(fig);
  function loop() {
    raf = 0; if (!visible) return;
    open += (target - open) * (reduce ? 1 : 0.12);
    lid.position.z = BODY_H + open * 9;
    controls.update(); renderer.render(scene, cam);
    raf = requestAnimationFrame(loop);
  }
  loop();
  fig.classList.add('ready');
}
start().catch(e => console.warn('hero3d', e));
