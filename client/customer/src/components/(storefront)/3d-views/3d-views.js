import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const toTextureUrl = (url) => {
  if (!url) return '';
  if (!url.includes('/storage/')) return url;

  const apiBase =
    import.meta.env.NEXT_PUBLIC_API_BASE_URL ||
    import.meta.env.VITE_API_BASE_URL ||
    'http://localhost:8000/api';
  const apiOrigin = apiBase.replace(/\/api\/?$/, '');
  const storagePath = url.split('/storage/', 2)[1];
  return `${apiOrigin}/api/storage/${storagePath}`;
};

const createShadowTexture = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(128, 128, 14, 128, 128, 122);
  gradient.addColorStop(0, 'rgba(2, 6, 23, 0.45)');
  gradient.addColorStop(0.55, 'rgba(15, 23, 42, 0.16)');
  gradient.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
};

const createHaloRingTexture = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(96, 165, 250, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.arc(128, 128, 92, 0, Math.PI * 2);
  ctx.stroke();
  return new THREE.CanvasTexture(canvas);
};

const createRoundedRectShape = (width, height, radius) => {
  const w = width / 2;
  const h = height / 2;
  const r = Math.min(radius, w * 0.45, h * 0.45);
  const shape = new THREE.Shape();

  shape.moveTo(-w + r, -h);
  shape.lineTo(w - r, -h);
  shape.quadraticCurveTo(w, -h, w, -h + r);
  shape.lineTo(w, h - r);
  shape.quadraticCurveTo(w, h, w - r, h);
  shape.lineTo(-w + r, h);
  shape.quadraticCurveTo(-w, h, -w, h - r);
  shape.lineTo(-w, -h + r);
  shape.quadraticCurveTo(-w, -h, -w + r, -h);

  return shape;
};

const normalizeExtrudeUVs = (geometry, width, height) => {
  const pos = geometry.attributes.position;
  const norm = geometry.attributes.normal;
  const uv = geometry.attributes.uv;
  if (!pos || !norm || !uv) return;

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nz = Math.abs(norm.getZ(i));

    if (nz > 0.65) {
      const u = (x + width / 2) / width;
      const v = (y + height / 2) / height;
      uv.setXY(i, u, v);
    }
  }
  uv.needsUpdate = true;
};

const buildRoundedSlabGeometry = (width, height, depth, cornerRadius = 0.16) => {
  const bevelSize = Math.min(0.032, cornerRadius * 0.25, depth * 0.22);
  const bevelThickness = bevelSize;
  const extrudeDepth = Math.max(0.02, depth - bevelThickness * 2);
  const innerWidth = Math.max(0.4, width - bevelSize * 2);
  const innerHeight = Math.max(0.4, height - bevelSize * 2);

  const shape = createRoundedRectShape(innerWidth, innerHeight, cornerRadius);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize,
    bevelThickness,
    curveSegments: 16,
  });

  geometry.translate(0, 0, -extrudeDepth / 2);
  normalizeExtrudeUVs(geometry, width, height);
  geometry.computeVertexNormals();
  return geometry;
};

export default function App({
  embedded = false,
  coverImage = '',
  imageUrl = '',
  images = [],
  isExpanded = false,
  onExpand,
}) {
  const containerRef = useRef(null);
  const rendererRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);
  const productModelRef = useRef(null);
  const slabMatsRef = useRef([]);
  const faceTexturesRef = useRef([]);
  const haloRingRef = useRef(null);
  const baseSizeRef = useRef({ width: 2.24, height: 2.24 });

  const targetCamPosRef = useRef(null);
  const targetLookAtRef = useRef(new THREE.Vector3(0, 1.15, 0));

  const productImageUrls = useMemo(() => {
    const raw = [
      ...(Array.isArray(images) ? images : []),
      coverImage,
      imageUrl,
    ];
    return [
      ...new Set(
        raw
          .filter((url) => typeof url === 'string' && url.trim())
          .map((url) => url.trim())
      ),
    ];
  }, [images, coverImage, imageUrl]);

  const productImageUrlsKey = JSON.stringify(productImageUrls);
  const [activeImageUrl, setActiveImageUrl] = useState(
    coverImage || imageUrl || productImageUrls[0] || ''
  );
  const selectedImageUrl = activeImageUrl || productImageUrls[0] || '';

  // UI & Interactive states
  const [autoRotate, setAutoRotate] = useState(false);
  const [thickness, setThickness] = useState(0.16);
  const [cornerRadius, setCornerRadius] = useState(0.16);
  const [glossiness, setGlossiness] = useState(0.32);
  const [bgColor, setBgColor] = useState('#0f172a');
  const [isTransparentBg, setIsTransparentBg] = useState(embedded);
  const [isLoadingTexture, setIsLoadingTexture] = useState(false);
  const [panelOpen, setPanelOpen] = useState(!embedded || isExpanded);
  const [activePreset, setActivePreset] = useState('front');

  const thicknessRef = useRef(thickness);
  thicknessRef.current = thickness;

  const cornerRadiusRef = useRef(cornerRadius);
  cornerRadiusRef.current = cornerRadius;

  useEffect(() => {
    setActiveImageUrl(coverImage || imageUrl || productImageUrls[0] || '');
  }, [coverImage, imageUrl, productImageUrlsKey]);

  useEffect(() => {
    setPanelOpen(!embedded || isExpanded);
  }, [embedded, isExpanded]);

  const toggleExpanded = (event) => {
    event.stopPropagation();
    onExpand?.();
  };

  // Initialize Three.js Scene once (Flat & straight front alignment by default)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = null;
    sceneRef.current = scene;

    const initialSize = container.getBoundingClientRect();
    const camera = new THREE.PerspectiveCamera(
      38,
      initialSize.width && initialSize.height
        ? initialSize.width / initialSize.height
        : 1,
      0.1,
      100
    );
    camera.position.set(0, 1.15, 4.4);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setSize(initialSize.width || 400, initialSize.height || 384);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.target.set(0, 1.15, 0);
    controls.minDistance = 1.5;
    controls.maxDistance = 10;
    controls.maxPolarAngle = Math.PI;
    controls.minPolarAngle = 0;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 1.4;
    controlsRef.current = controls;

    const onControlStart = () => {
      targetCamPosRef.current = null;
    };
    controls.addEventListener('start', onControlStart);

    // Studio Lighting for rounded edge slab
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 0.72);
    hemiLight.position.set(0, 10, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.3);
    keyLight.position.set(3.5, 5.5, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.9);
    rimLight.position.set(-4.5, 3.5, -4);
    scene.add(rimLight);

    const bottomFill = new THREE.DirectionalLight(0xfde68a, 0.35);
    bottomFill.position.set(0, -4, 3);
    scene.add(bottomFill);

    // [0] Front/Back: Transparent plate BG (alpha cutouts + hidden until texture loads)
    const frontBackMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 1,
      alphaTest: 0.01,
      visible: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    // [1] Side/bevel BG: opacity 0 so everything behind is visible
    const edgeMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const slabMats = [frontBackMat, edgeMat];
    slabMatsRef.current = slabMats;

    const productGeometry = buildRoundedSlabGeometry(
      2.24,
      2.24,
      thicknessRef.current,
      cornerRadiusRef.current
    );
    const productModel = new THREE.Mesh(productGeometry, slabMats);
    productModel.position.set(0, 1.15, 0);
    productModel.rotation.set(0, 0, 0);
    productModelRef.current = productModel;
    scene.add(productModel);

    // Static ground contact shadow
    const shadowTexture = createShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(3.2, 1.3);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, -0.25, 0);
    scene.add(shadowPlane);

    // Decorative pedestal ring
    const haloTexture = createHaloRingTexture();
    const haloGeo = new THREE.PlaneGeometry(2.9, 2.9);
    const haloMat = new THREE.MeshBasicMaterial({
      map: haloTexture,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const haloRing = new THREE.Mesh(haloGeo, haloMat);
    haloRing.rotation.x = -Math.PI / 2;
    haloRing.position.set(0, -0.23, 0);
    haloRingRef.current = haloRing;
    scene.add(haloRing);

    const handleResize = () => {
      const size = container.getBoundingClientRect();
      const width = size.width || 400;
      const height = size.height || 384;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    window.addEventListener('resize', handleResize);
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let animationFrameId;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      if (haloRingRef.current) {
        haloRingRef.current.rotation.z = elapsed * 0.14;
      }

      if (targetCamPosRef.current) {
        camera.position.lerp(targetCamPosRef.current, 0.09);
        controls.target.lerp(targetLookAtRef.current, 0.09);
        if (camera.position.distanceTo(targetCamPosRef.current) < 0.02) {
          camera.position.copy(targetCamPosRef.current);
          targetCamPosRef.current = null;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      controls.removeEventListener('start', onControlStart);
      window.removeEventListener('resize', handleResize);
      resizeObserver.disconnect();
      controls.dispose();
      productModelRef.current?.geometry?.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTexture.dispose();
      haloGeo.dispose();
      haloMat.dispose();
      haloTexture.dispose();
      faceTexturesRef.current.forEach((tex) => tex?.dispose());
      slabMats.forEach((mat) => mat.dispose());
      renderer.dispose();
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    const dist = isExpanded ? 3.55 : 4.4;
    controls.target.set(0, 1.15, 0);
    camera.position.set(0, 1.15, dist);
    camera.updateProjectionMatrix();
    controls.update();
  }, [isExpanded]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  useEffect(() => {
    const edgeMat = slabMatsRef.current[1];
    if (!edgeMat) return;
    edgeMat.opacity = 0;
    edgeMat.transparent = true;
    edgeMat.depthWrite = false;
    edgeMat.needsUpdate = true;
  }, [glossiness]);

  const syncModelGeometry = (width, height, depth, radius) => {
    if (!productModelRef.current) return;
    const oldGeo = productModelRef.current.geometry;
    productModelRef.current.geometry = buildRoundedSlabGeometry(
      width,
      height,
      depth,
      radius
    );
    oldGeo.dispose();
  };

  useEffect(() => {
    const { width, height } = baseSizeRef.current;
    syncModelGeometry(width, height, thickness, cornerRadius);
  }, [thickness, cornerRadius]);

  // Load primary texture onto rounded slab with transparent plate BG until ready
  useEffect(() => {
    const frontBackMat = slabMatsRef.current[0];
    if (!frontBackMat) return undefined;

    faceTexturesRef.current.forEach((tex) => tex?.dispose());
    faceTexturesRef.current = [];

    const orderedUrls = [
      toTextureUrl(selectedImageUrl),
      ...JSON.parse(productImageUrlsKey || '[]')
        .filter((url) => url !== selectedImageUrl)
        .map((url) => toTextureUrl(url)),
    ].filter(Boolean);

    frontBackMat.map = null;
    frontBackMat.visible = false;
    frontBackMat.color.set('#ffffff');
    frontBackMat.needsUpdate = true;

    if (!orderedUrls.length) return undefined;

    let cancelled = false;
    setIsLoadingTexture(true);
    const textureLoader = new THREE.TextureLoader();
    textureLoader.setCrossOrigin('anonymous');

    const primaryUrl = orderedUrls[0];
    textureLoader.load(
      primaryUrl,
      (texture) => {
        if (cancelled) {
          texture.dispose();
          return;
        }
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 8;
        faceTexturesRef.current[0] = texture;

        frontBackMat.map = texture;
        frontBackMat.visible = true;
        frontBackMat.color.set('#ffffff');
        frontBackMat.needsUpdate = true;

        if (texture.image) {
          const w = texture.image.naturalWidth || texture.image.width || 1;
          const h = texture.image.naturalHeight || texture.image.height || 1;
          const aspect = w / h;
          const maxSize = 2.32;
          const width = aspect >= 1 ? maxSize : maxSize * aspect;
          const height = aspect >= 1 ? maxSize / aspect : maxSize;

          baseSizeRef.current = { width, height };
          syncModelGeometry(
            width,
            height,
            thicknessRef.current,
            cornerRadiusRef.current
          );
        }
        setIsLoadingTexture(false);
      },
      undefined,
      () => {
        console.warn(`Could not load 3D product texture: ${primaryUrl}`);
        if (!cancelled) setIsLoadingTexture(false);
      }
    );

    return () => {
      cancelled = true;
    };
  }, [selectedImageUrl, productImageUrlsKey]);

  const setCameraPreset = (preset) => {
    const dist = isExpanded ? 3.55 : 4.4;
    const positions = {
      front: [0, 1.15, dist],
      back: [0, 1.15, -dist],
      side: [dist, 1.15, 0],
      '3/4': [dist * 0.48, 1.38, dist * 0.86],
    };

    const [x, y, z] = positions[preset] || positions.front;
    targetCamPosRef.current = new THREE.Vector3(x, y, z);
    targetLookAtRef.current.set(0, 1.15, 0);
    setActivePreset(preset);
  };

  const handleResetCamera = () => {
    setAutoRotate(false);
    if (productModelRef.current) {
      productModelRef.current.rotation.set(0, 0, 0);
    }
    setCameraPreset('front');
  };

  const handleSnapshot = () => {
    const renderer = rendererRef.current;
    if (!renderer) return;

    const webglCanvas = renderer.domElement;
    const link = document.createElement('a');
    link.download = 'product-3d-view.png';

    if (isTransparentBg) {
      link.href = webglCanvas.toDataURL('image/png');
      link.click();
      return;
    }

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = webglCanvas.width;
    exportCanvas.height = webglCanvas.height;
    const ctx = exportCanvas.getContext('2d');
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    ctx.drawImage(webglCanvas, 0, 0);
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
  };

  const showExtendedControls = !embedded || isExpanded;
  const rootBackground = isTransparentBg
    ? 'transparent'
    : `radial-gradient(circle at 50% 32%, rgba(255, 255, 255, 0.14) 0%, ${bgColor} 68%, #020617 100%)`;

  return (
    <div
      className="p3d-root"
      style={{ background: rootBackground }}
      onDoubleClick={handleResetCamera}
    >
      <style>{`
        .p3d-root {
          position: ${embedded ? 'absolute' : 'relative'};
          inset: ${embedded ? '0' : 'auto'};
          width: ${embedded ? '100%' : '100vw'};
          height: ${embedded ? '100%' : '100vh'};
          overflow: hidden;
          color: #f8fafc;
          font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
          user-select: none;
          transition: background 0.25s ease;
        }
        .p3d-canvas {
          width: 100%;
          height: 100%;
          cursor: grab;
        }
        .p3d-canvas:active {
          cursor: grabbing;
        }

        .p3d-glass {
          background: linear-gradient(145deg, rgba(15, 23, 42, 0.62), rgba(30, 41, 59, 0.36));
          backdrop-filter: blur(16px) saturate(160%);
          -webkit-backdrop-filter: blur(16px) saturate(160%);
          border: 1px solid rgba(255, 255, 255, 0.16);
          box-shadow: 0 12px 36px rgba(2, 6, 23, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.12);
        }

        .p3d-top-left {
          position: absolute;
          top: 14px;
          left: 14px;
          z-index: 30;
          display: flex;
          gap: 8px;
        }
        .p3d-icon-btn {
          width: 38px;
          height: 38px;
          border-radius: 9999px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #f8fafc;
          cursor: pointer;
          transition: transform 0.18s ease, background 0.18s ease, border-color 0.18s ease;
        }
        .p3d-icon-btn:hover {
          background: rgba(245, 158, 11, 0.24);
          border-color: rgba(251, 191, 36, 0.6);
          transform: translateY(-1px);
        }
        .p3d-icon-btn.active {
          background: linear-gradient(135deg, #d97706, #f59e0b);
          border-color: rgba(254, 243, 199, 0.75);
          color: #0f172a;
        }

        .p3d-hint {
          position: absolute;
          top: 14px;
          left: 50%;
          transform: translateX(-50%);
          z-index: 20;
          padding: 7px 16px;
          border-radius: 9999px;
          font-size: 12px;
          color: #e2e8f0;
          display: flex;
          align-items: center;
          gap: 10px;
          pointer-events: none;
          white-space: nowrap;
        }
        .p3d-dot {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: #fbbf24;
        }

        .p3d-panel {
          position: absolute;
          top: 14px;
          right: 14px;
          z-index: 35;
          width: 254px;
          border-radius: 18px;
          padding: 15px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          animation: p3dFadeIn 0.2s ease;
        }
        @keyframes p3dFadeIn {
          from { opacity: 0; transform: translateY(-6px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .p3d-panel-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid rgba(255, 255, 255, 0.12);
          padding-bottom: 8px;
        }
        .p3d-panel-header h3 {
          font-size: 13px;
          font-weight: 600;
          letter-spacing: 0.03em;
          color: #fef3c7;
          margin: 0;
        }
        .p3d-close-btn {
          background: transparent;
          border: none;
          color: #94a3b8;
          cursor: pointer;
          padding: 2px;
          display: flex;
        }
        .p3d-close-btn:hover { color: #f8fafc; }

        .p3d-section-label {
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: #cbd5e1;
          display: flex;
          justify-content: space-between;
          margin-bottom: 5px;
        }

        .p3d-color-row {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .p3d-color-input {
          width: 38px;
          height: 30px;
          padding: 0;
          border: 1px solid rgba(255, 255, 255, 0.2);
          border-radius: 8px;
          background: transparent;
          cursor: pointer;
        }
        .p3d-hex-label {
          flex: 1;
          font-size: 11.5px;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          color: #e2e8f0;
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 8px;
          padding: 6px 8px;
        }

        .p3d-btn-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 5px;
        }
        .p3d-btn-row {
          display: flex;
          gap: 6px;
        }
        .p3d-btn {
          flex: 1;
          background: rgba(255, 255, 255, 0.06);
          color: #e2e8f0;
          border: 1px solid rgba(255, 255, 255, 0.13);
          border-radius: 10px;
          padding: 7px 6px;
          font-size: 11.5px;
          font-weight: 500;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          transition: 0.18s ease;
        }
        .p3d-btn:hover {
          background: rgba(255, 255, 255, 0.14);
        }
        .p3d-btn.active {
          background: linear-gradient(135deg, #d97706, #f59e0b);
          border-color: rgba(254, 243, 199, 0.75);
          color: #0f172a;
          font-weight: 600;
        }

        .p3d-slider {
          -webkit-appearance: none;
          appearance: none;
          width: 100%;
          height: 5px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.16);
          outline: none;
        }
        .p3d-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: #fbbf24;
          border: 2px solid #0f172a;
          cursor: pointer;
          box-shadow: 0 0 10px rgba(251, 191, 36, 0.65);
        }

        .p3d-thumbs {
          position: absolute;
          bottom: 14px;
          left: 50%;
          transform: translateX(-50%);
          z-index: 30;
          display: flex;
          gap: 8px;
          padding: 6px;
          border-radius: 15px;
          max-width: calc(100% - 28px);
          overflow-x: auto;
        }
        .p3d-thumb {
          width: 46px;
          height: 46px;
          border-radius: 10px;
          overflow: hidden;
          border: 2px solid transparent;
          padding: 0;
          cursor: pointer;
          background: rgba(15, 23, 42, 0.55);
          transition: transform 0.18s ease, border-color 0.18s ease;
          flex-shrink: 0;
        }
        .p3d-thumb img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .p3d-thumb:hover { transform: scale(1.06); }
        .p3d-thumb.active {
          border-color: #fbbf24;
          box-shadow: 0 0 14px rgba(251, 191, 36, 0.55);
        }

        .p3d-loader {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          z-index: 25;
          width: 36px;
          height: 36px;
          border-radius: 50%;
          border: 3px solid rgba(255, 255, 255, 0.16);
          border-top-color: #fbbf24;
          animation: p3dSpin 0.8s linear infinite;
          pointer-events: none;
        }
        @keyframes p3dSpin {
          to { transform: translate(-50%, -50%) rotate(360deg); }
        }
      `}</style>

      <div className="p3d-top-left">
        {embedded && (
          <button
            type="button"
            className="p3d-icon-btn p3d-glass"
            onClick={toggleExpanded}
            aria-label={isExpanded ? 'Restore size' : 'Expand 3D view'}
            title={isExpanded ? 'Restore size' : 'Expand 3D view'}
          >
            {isExpanded ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
          </button>
        )}
        {showExtendedControls && (
          <>
            <button
              type="button"
              className={`p3d-icon-btn p3d-glass ${autoRotate ? 'active' : ''}`}
              onClick={() => setAutoRotate((p) => !p)}
              title={autoRotate ? 'Pause rotation' : 'Auto rotate'}
            >
              {autoRotate ? <Pause size={16} /> : <Play size={16} />}
            </button>
            <button
              type="button"
              className="p3d-icon-btn p3d-glass"
              onClick={handleSnapshot}
              title="Save 3D snapshot (PNG)"
            >
              <Camera size={16} />
            </button>
            {!panelOpen && (
              <button
                type="button"
                className="p3d-icon-btn p3d-glass"
                onClick={() => setPanelOpen(true)}
                title="Open 3D controls"
              >
                <SlidersHorizontal size={16} />
              </button>
            )}
          </>
        )}
      </div>

      {!embedded && (
        <div className="p3d-hint p3d-glass">
          <span>ড্র্যাগ: ৩৬০° ঘোরান</span>
          <span className="p3d-dot" />
          <span>স্ক্রল: জুম</span>
          <span className="p3d-dot" />
          <span>ডাবল-ক্লিক: সমতল রিসেট</span>
        </div>
      )}

      {showExtendedControls && panelOpen && (
        <div className="p3d-panel p3d-glass">
          <div className="p3d-panel-header">
            <h3>3D Studio Controls</h3>
            <button
              type="button"
              className="p3d-close-btn"
              onClick={() => setPanelOpen(false)}
              aria-label="Close panel"
            >
              <X size={16} />
            </button>
          </div>

          <div>
            <div className="p3d-section-label"><span>Camera View</span></div>
            <div className="p3d-btn-grid">
              {['front', '3/4', 'side', 'back'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`p3d-btn ${activePreset === preset ? 'active' : ''}`}
                  onClick={() => setCameraPreset(preset)}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="p3d-section-label">
              <span>Background Color</span>
              <span>{isTransparentBg ? 'Transparent' : bgColor.toUpperCase()}</span>
            </div>
            <div className="p3d-color-row">
              <input
                type="color"
                value={bgColor}
                onChange={(e) => {
                  setBgColor(e.target.value);
                  setIsTransparentBg(false);
                }}
                aria-label="Background color"
                className="p3d-color-input"
              />
              <span className="p3d-hex-label">
                {isTransparentBg ? 'NONE' : bgColor.toUpperCase()}
              </span>
              <button
                type="button"
                className={`p3d-btn ${isTransparentBg ? 'active' : ''}`}
                onClick={() => setIsTransparentBg((prev) => !prev)}
              >
                {isTransparentBg ? 'Solid' : 'Clear'}
              </button>
            </div>
          </div>

          <div>
            <div className="p3d-section-label">
              <span>Corner Roundness</span>
              <span>{cornerRadius.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min="0.02"
              max="0.45"
              step="0.02"
              value={cornerRadius}
              onChange={(e) => setCornerRadius(parseFloat(e.target.value))}
              className="p3d-slider"
            />
          </div>

          <div>
            <div className="p3d-section-label">
              <span>Slab Depth</span>
              <span>{thickness.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min="0.06"
              max="0.55"
              step="0.02"
              value={thickness}
              onChange={(e) => setThickness(parseFloat(e.target.value))}
              className="p3d-slider"
            />
          </div>

          <div>
            <div className="p3d-section-label">
              <span>Edge Gloss</span>
              <span>{Math.round(glossiness * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={glossiness}
              onChange={(e) => setGlossiness(parseFloat(e.target.value))}
              className="p3d-slider"
            />
          </div>

          <div className="p3d-btn-row">
            <button
              type="button"
              className="p3d-btn"
              onClick={handleResetCamera}
            >
              <RotateCcw size={13} /> Reset Flat
            </button>
          </div>
        </div>
      )}

      {productImageUrls.length > 1 && showExtendedControls && (
        <div className="p3d-thumbs p3d-glass">
          {productImageUrls.map((url, idx) => (
            <button
              key={`${url}-${idx}`}
              type="button"
              className={`p3d-thumb ${selectedImageUrl === url ? 'active' : ''}`}
              onClick={() => setActiveImageUrl(url)}
              title={`View image ${idx + 1}`}
            >
              <img src={toTextureUrl(url)} alt={`Product angle ${idx + 1}`} />
            </button>
          ))}
        </div>
      )}

      {isLoadingTexture && <div className="p3d-loader" />}
      <div className="p3d-canvas" ref={containerRef} />
    </div>
  );
}