import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'postprocessing';
import { RenderPass, EffectPass, BloomEffect, FXAAEffect } from 'postprocessing';

// --- STATE VARIABLES ---
const checkoutBtn = document.querySelector('.checkout-btn');
const successModal = document.getElementById('success-modal');
let isCheckingOut = false;

// --- 1. SETUP SCENE, CAMERA, RENDERER ---
const canvas = document.querySelector('#webgl-canvas');
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#0a0a0a', 0.02);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 2, 8);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

// --- 2. POST-PROCESSING (Bloom Effect) ---
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomEffect = new BloomEffect({ intensity: 1.5, luminanceThreshold: 0.2, luminanceSmoothing: 0.9 });
composer.addPass(new EffectPass(camera, bloomEffect, new FXAAEffect()));

// --- 3. CONTROLS ---
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.enablePan = false;

// --- 4. LIGHTING ---
scene.add(new THREE.AmbientLight(0xffffff, 0.5));
const blueLight = new THREE.PointLight('#05d9e8', 10, 10);
scene.add(blueLight);

// --- 5. THE 3D OBJECTS ---
const coreGroup = new THREE.Group();
scene.add(coreGroup);

const coreMaterial = new THREE.MeshPhysicalMaterial({
  color: '#ff2a6d',
  emissive: '#ff2a6d',
  emissiveIntensity: 0.5,
  metalness: 0.1,
  roughness: 0.1,
  transmission: 0.9,
  ior: 1.5,
  thickness: 2,
  clearcoat: 1,
});

const coreMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 1), coreMaterial);
coreGroup.add(coreMesh);

const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.02, 16, 100), new THREE.MeshStandardMaterial({ color: '#ffffff' }));
const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.02, 16, 100), new THREE.MeshStandardMaterial({ color: '#ffffff' }));
ring1.rotation.x = Math.PI / 2;
coreGroup.add(ring1, ring2);

// --- 6. PARTICLES ---
const particlesGeo = new THREE.BufferGeometry();
const posArray = new Float32Array(2000 * 3).fill().map(() => (Math.random() - 0.5) * 20);
particlesGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
const particlesMesh = new THREE.Points(particlesGeo, new THREE.PointsMaterial({ size: 0.02, color: 0xffffff }));
scene.add(particlesMesh);

let mouseX = 0, mouseY = 0;
document.addEventListener('mousemove', (e) => {
  mouseX = (e.clientX / window.innerWidth) * 2 - 1;
  mouseY = -(e.clientY / window.innerHeight) * 2 + 1;
});

// --- 7. UI INTERACTION LOGIC ---
const colorButtons = document.querySelectorAll('.color-btn');
colorButtons.forEach(btn => {
  btn.addEventListener('click', (e) => {
    colorButtons.forEach(b => b.classList.remove('active'));
    e.target.classList.add('active');
    const newColor = new THREE.Color(e.target.dataset.color);
    coreMaterial.color.set(newColor);
    coreMaterial.emissive.set(newColor);
    blueLight.color.set(newColor);
  });
});

const matGlassBtn = document.getElementById('mat-glass');
const matMetalBtn = document.getElementById('mat-metal');

matGlassBtn.addEventListener('click', () => {
  matGlassBtn.classList.add('active');
  matMetalBtn.classList.remove('active');
  coreMaterial.transmission = 0.9;
  coreMaterial.metalness = 0.1;
});

matMetalBtn.addEventListener('click', () => {
  matMetalBtn.classList.add('active');
  matGlassBtn.classList.remove('active');
  coreMaterial.transmission = 0.0;
  coreMaterial.metalness = 0.8;
});

// --- 8. CHECKOUT SEQUENCE ---
checkoutBtn.addEventListener('click', () => {
  isCheckingOut = true;
  document.querySelector('.glass-panel').style.opacity = '0';
  bloomEffect.intensity = 4.0;

  const targetPosition = new THREE.Vector3(0, 0, 0);
  const zoomInterval = setInterval(() => {
    camera.position.lerp(targetPosition, 0.05);
    controls.target.lerp(targetPosition, 0.05);
    if (camera.position.distanceTo(targetPosition) < 1.5) {
      clearInterval(zoomInterval);
      successModal.classList.remove('modal-hidden');
    }
  }, 16);
});

// --- 9. ANIMATION LOOP ---
const clock = new THREE.Clock();
function animate() {
  const t = clock.getElapsedTime();

  coreGroup.position.y = Math.sin(t * 0.5) * 0.2;
  coreMesh.rotation.y = t * 0.2;
  particlesMesh.rotation.y = t * 0.1 + (mouseX * 0.5);
  particlesMesh.rotation.x = mouseY * 0.5;
  
  ring1.rotation.y = t * 0.5;
  ring2.rotation.x = t * -0.3;

  controls.update();
  composer.render(); 
  requestAnimationFrame(animate);
}
animate();

// --- 10. HANDLE RESIZING ---
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});