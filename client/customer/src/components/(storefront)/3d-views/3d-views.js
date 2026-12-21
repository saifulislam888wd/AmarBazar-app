import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export default function App({ embedded = false, coverImage = '', imageUrl = '' }) {
  const containerRef = useRef(null);
  const posterMatRef = useRef(null);
  const sideMatRef = useRef(null);
  const posterTextureRef = useRef(null);
  const productModelRef = useRef(null);
  const selectedImageUrl = coverImage || imageUrl;

  // Refs to store Three.js instances for clean updates without re-creating the scene
  const shirtMatRef = useRef(null);
  const pantsMatRef = useRef(null);
  const allMaterialsRef = useRef([]);
  const gridRef = useRef(null);
  const pedestalRef = useRef(null);
  const controlsRef = useRef(null);
  const cameraRef = useRef(null);

  // React state for UI controls
  const [showGrid, setShowGrid] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);

  // Initialize Three.js scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Scene, Camera, Renderer
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1e2631);
    scene.fog = new THREE.Fog(0x1e2631, 10, 26);

    const initialSize = container.getBoundingClientRect();
    const camera = new THREE.PerspectiveCamera(
      45,
      initialSize.width && initialSize.height
        ? initialSize.width / initialSize.height
        : 1,
      0.1,
      100
    );
    camera.position.set(0, 1.2, 4.5);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(initialSize.width || 400, initialSize.height || 384);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Controls - Full 360 degree rotation enabled (top, bottom, left, right)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(0, 0.9, 0);
    controls.minDistance = 1.2;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI;
    controls.minPolarAngle = 0;
    controls.autoRotateSpeed = 2.0;
    controlsRef.current = controls;

    // Lighting
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x334155, 0.9);
    hemiLight.position.set(0, 10, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfff5e6, 1.6);
    dirLight.position.set(3.5, 6, 4);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.7);
    rimLight.position.set(-4, 4, -3);
    scene.add(rimLight);

    // নিচের অংশ আলোকিত করার জন্য লাইট
    const bottomLight = new THREE.DirectionalLight(0xffffff, 0.65);
    bottomLight.position.set(0, -5, 2);
    scene.add(bottomLight);

    // Floor Grid & Pedestal
    const grid = new THREE.GridHelper(24, 24, 0x475569, 0x2c3645);
    scene.add(grid);
    gridRef.current = grid;

    const pedestalGeo = new THREE.CylinderGeometry(1.1, 1.15, 0.06, 64);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x3b4452,
      roughness: 0.7,
      metalness: 0.1,
      side: THREE.DoubleSide,
    });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.y = 0.03;
    pedestal.receiveShadow = true;
    scene.add(pedestal);
    pedestalRef.current = pedestal;

    // Materials
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a07b, roughness: 0.65 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1a1614, roughness: 0.9 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0x556b4f, roughness: 0.8 }); // Olive Jacket/Shirt
    const innerMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 }); // White T-shirt
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x26384d, roughness: 0.85 }); // Dark Jeans
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x6b7260, roughness: 0.75 });
    const soleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });

    shirtMatRef.current = shirtMat;
    pantsMatRef.current = pantsMat;
    const allMaterials = [skinMat, hairMat, shirtMat, innerMat, pantsMat, shoeMat, soleMat];
    allMaterialsRef.current = allMaterials;

    const geometries = [pedestalGeo];
    function makePart(geo, mat, x = 0, y = 0, z = 0) {
      geometries.push(geo);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      return m;
    }

    // 3D product slab: the selected detail-page image is wrapped around a real depth model.
    const posterMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    posterMatRef.current = posterMat;

    const sideMat = new THREE.MeshStandardMaterial({
      color: 0xdbe3ea,
      roughness: 0.62,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });
    sideMatRef.current = sideMat;
    const productModel = makePart(
      new THREE.BoxGeometry(2.24, 2.24, 0.18),
      [sideMat, sideMat, sideMat, sideMat, posterMat, sideMat],
      0,
      1.18,
      0
    );
    productModel.rotation.y = -0.18;
    productModel.castShadow = true;
    productModel.receiveShadow = true;
    productModelRef.current = productModel;
    scene.add(productModel);

    // Resize handler
    const handleResize = () => {
      const size = container.getBoundingClientRect();
      const width = size.width || 400;
      const height = size.height || 384;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    window.addEventListener('resize', handleResize);

    // Animation loop
    let animationFrameId;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // Cleanup on unmount
    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      geometries.forEach((geo) => geo.dispose());
      posterTextureRef.current?.dispose();
      [...allMaterials, pedestalMat, eyeMat, posterMat, sideMat].forEach((mat) => mat.dispose());
      renderer.dispose();
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update grid & pedestal visibility via ref
  useEffect(() => {
    if (gridRef.current) gridRef.current.visible = showGrid;
    if (pedestalRef.current) pedestalRef.current.visible = showGrid;
  }, [showGrid]);

  // Update wireframe mode via ref
  useEffect(() => {
    allMaterialsRef.current.forEach((mat) => {
      mat.wireframe = wireframe;
    });
    if (posterMatRef.current) posterMatRef.current.wireframe = wireframe;
    if (sideMatRef.current) sideMatRef.current.wireframe = wireframe;
  }, [wireframe]);

  // Update autoRotate via ref
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
      controlsRef.current.autoRotateSpeed = 2.0;
    }
  }, [autoRotate]);

  useEffect(() => {
    if (!posterMatRef.current) return undefined;

    if (!selectedImageUrl) {
      if (posterTextureRef.current) {
        posterTextureRef.current.dispose();
        posterTextureRef.current = null;
      }
      posterMatRef.current.map = null;
      posterMatRef.current.needsUpdate = true;
      return undefined;
    }

    let cancelled = false;
    const textureLoader = new THREE.TextureLoader();
    textureLoader.load(selectedImageUrl, (texture) => {
      if (cancelled) {
        texture.dispose();
        return;
      }

      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;
      if (posterTextureRef.current) {
        posterTextureRef.current.dispose();
      }
      posterTextureRef.current = texture;
      if (posterMatRef.current) {
        posterMatRef.current.map = texture;
        posterMatRef.current.needsUpdate = true;
      }

      if (productModelRef.current && texture.image) {
        const imageWidth = texture.image.naturalWidth || texture.image.width || 1;
        const imageHeight = texture.image.naturalHeight || texture.image.height || 1;
        const aspect = imageWidth / imageHeight;
        const maxSize = 2.36;
        const width = aspect >= 1 ? maxSize : maxSize * aspect;
        const height = aspect >= 1 ? maxSize / aspect : maxSize;
        const depth = Math.max(0.16, Math.min(0.32, width * 0.08));

        const oldGeometry = productModelRef.current.geometry;
        productModelRef.current.geometry = new THREE.BoxGeometry(width, height, depth);
        oldGeometry.dispose();
      }
    });

    return () => {
      cancelled = true;
    };
  }, [selectedImageUrl]);

  // Reset camera position & target
  const handleResetCamera = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(0, 1.2, 4.5);
      controlsRef.current.target.set(0, 0.9, 0);
      controlsRef.current.update();
    }
  };

  return (
    <div className="product-3d-viewer">
      <style>{`
        .product-3d-viewer {
          position: ${embedded ? 'absolute' : 'relative'};
          inset: ${embedded ? '0' : 'auto'};
          width: ${embedded ? '100%' : '100vw'};
          height: ${embedded ? '100%' : '100vh'};
          overflow: hidden;
          background: #1b222c;
          color: #e2e8f0;
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        }
        .product-3d-viewer #canvas-container {
          width: 100%;
          height: 100%;
          cursor: grab;
        }
        .product-3d-viewer #canvas-container:active {
          cursor: grabbing;
        }

        /* Top Bar */
        .top-bar {
          position: ${embedded ? 'absolute' : 'fixed'};
          top: 14px;
          left: 50%;
          transform: translateX(-50%);
          background: rgba(15, 23, 42, 0.78);
          backdrop-filter: blur(8px);
          border: 1px solid rgba(148, 163, 184, 0.2);
          padding: 8px 18px;
          border-radius: 999px;
          font-size: 13px;
          display: flex;
          gap: 14px;
          align-items: center;
          pointer-events: none;
          z-index: 10;
          white-space: nowrap;
        }

        /* Right Panel */
        .panel {
          position: fixed;
          top: 16px;
          right: 16px;
          width: 240px;
          background: rgba(15, 23, 42, 0.82);
          backdrop-filter: blur(10px);
          border: 1px solid rgba(148, 163, 184, 0.2);
          border-radius: 12px;
          padding: 16px;
          z-index: 10;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .panel h3 {
          font-size: 14px;
          font-weight: 600;
          color: #f8fafc;
          border-bottom: 1px solid rgba(148, 163, 184, 0.2);
          padding-bottom: 8px;
        }
        .info-row {
          display: flex;
          justify-content: space-between;
          font-size: 12px;
          color: #94a3b8;
        }
        .info-row span:last-child { color: #e2e8f0; }

        .control-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
          font-size: 12px;
        }
        .btn-row {
          display: flex;
          gap: 6px;
        }
        .panel button {
          flex: 1;
          background: #334155;
          color: #f8fafc;
          border: 1px solid rgba(148, 163, 184, 0.25);
          border-radius: 8px;
          padding: 7px 10px;
          font-size: 12px;
          cursor: pointer;
          transition: 0.2s;
        }
        .panel button:hover { background: #475569; }
        .panel button.active { background: #3b82f6; border-color: #60a5fa; }

        .color-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .panel input[type="color"] {
          width: 34px;
          height: 26px;
          border: none;
          border-radius: 4px;
          background: transparent;
          cursor: pointer;
        }
      `}</style>

      <div className={embedded ? 'hidden' : 'top-bar'}>
        <span>Left Click + Drag: 360° ঘোরান</span>
        <span>•</span>
        <span>Scroll: জুম</span>
        <span>•</span>
        <span>Right Click + Drag: প্যান</span>
      </div>

      <div className={embedded ? 'hidden' : 'panel'}>
        <h3>3D Orbit Viewer</h3>
        <div className="info-row">
          <span>Model:</span>
          <span>3D Product Image</span>
        </div>
        <div className="info-row">
          <span>View:</span>
          <span>Full 360°</span>
        </div>

        <div className="btn-row">
          <button
            className={showGrid ? 'active' : ''}
            onClick={() => setShowGrid((prev) => !prev)}
          >
            Grid &amp; Floor
          </button>
          <button
            className={wireframe ? 'active' : ''}
            onClick={() => setWireframe((prev) => !prev)}
          >
            Wireframe
          </button>
        </div>

        <div className="btn-row">
          <button
            className={autoRotate ? 'active' : ''}
            onClick={() => setAutoRotate((prev) => !prev)}
          >
            Auto Rotate
          </button>
          <button onClick={handleResetCamera}>Reset</button>
        </div>
      </div>

      <div id="canvas-container" ref={containerRef} />
    </div>
  );
}