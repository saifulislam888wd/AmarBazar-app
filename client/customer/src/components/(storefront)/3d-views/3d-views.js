import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export default function App({ embedded = false, onClose }) {
  const containerRef = useRef(null);

  // Refs to store Three.js instances for clean updates without re-creating the scene
  const shirtMatRef = useRef(null);
  const pantsMatRef = useRef(null);
  const allMaterialsRef = useRef([]);
  const gridRef = useRef(null);
  const pedestalRef = useRef(null);
  const controlsRef = useRef(null);
  const cameraRef = useRef(null);

  // React state for UI controls
  const [shirtColor, setShirtColor] = useState('#556b4f');
  const [pantsColor, setPantsColor] = useState('#26384d');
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

    // Build 3D Human Group
    const human = new THREE.Group();
    human.position.y = 0.06;

    // Head & Hair
    const head = makePart(new THREE.SphereGeometry(0.14, 32, 32), skinMat, 0, 1.66, 0);
    head.scale.set(0.92, 1.08, 0.96);
    human.add(head);

    const hair = makePart(
      new THREE.SphereGeometry(0.143, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat,
      0,
      1.68,
      -0.01
    );
    hair.scale.set(0.95, 1.06, 0.98);
    human.add(hair);

    // Eyes
    human.add(makePart(new THREE.SphereGeometry(0.014, 12, 12), eyeMat, -0.045, 1.67, 0.122));
    human.add(makePart(new THREE.SphereGeometry(0.014, 12, 12), eyeMat, 0.045, 1.67, 0.122));

    // Neck
    human.add(makePart(new THREE.CylinderGeometry(0.052, 0.06, 0.11, 20), skinMat, 0, 1.51, 0));

    // Torso (White inner T-shirt + Olive Overshirt panels)
    human.add(makePart(new THREE.BoxGeometry(0.32, 0.52, 0.19), innerMat, 0, 1.22, 0.005));
    human.add(makePart(new THREE.BoxGeometry(0.14, 0.54, 0.21), shirtMat, -0.115, 1.22, 0));
    human.add(makePart(new THREE.BoxGeometry(0.14, 0.54, 0.21), shirtMat, 0.115, 1.22, 0));
    human.add(makePart(new THREE.BoxGeometry(0.36, 0.54, 0.08), shirtMat, 0, 1.22, -0.07));
    human.add(
      makePart(
        new THREE.CylinderGeometry(0.085, 0.11, 0.06, 20, 1, true, Math.PI * 0.15, Math.PI * 1.7),
        shirtMat,
        0,
        1.49,
        0
      )
    );

    // Arms & Hands
    [-1, 1].forEach((side) => {
      human.add(makePart(new THREE.SphereGeometry(0.075, 20, 20), shirtMat, side * 0.23, 1.42, 0));

      const upperArm = makePart(
        new THREE.CylinderGeometry(0.058, 0.05, 0.3, 20),
        shirtMat,
        side * 0.245,
        1.26,
        0
      );
      upperArm.rotation.z = side * 0.08;
      human.add(upperArm);

      const lowerArm = makePart(
        new THREE.CylinderGeometry(0.048, 0.042, 0.26, 20),
        shirtMat,
        side * 0.265,
        1.0,
        0.01
      );
      lowerArm.rotation.z = side * 0.05;
      human.add(lowerArm);

      const hand = makePart(
        new THREE.SphereGeometry(0.042, 16, 16),
        skinMat,
        side * 0.275,
        0.85,
        0.015
      );
      hand.scale.set(0.8, 1.25, 0.65);
      human.add(hand);
    });

    // Pelvis / Belt area
    human.add(makePart(new THREE.BoxGeometry(0.33, 0.14, 0.2), pantsMat, 0, 0.9, 0));

    // Legs & Shoes
    [-1, 1].forEach((side) => {
      const x = side * 0.095;
      human.add(makePart(new THREE.CylinderGeometry(0.082, 0.068, 0.4, 20), pantsMat, x, 0.65, 0));
      human.add(makePart(new THREE.CylinderGeometry(0.066, 0.052, 0.4, 20), pantsMat, x, 0.26, 0));
      human.add(makePart(new THREE.BoxGeometry(0.105, 0.075, 0.22), shoeMat, x, 0.055, 0.04));
      human.add(makePart(new THREE.BoxGeometry(0.11, 0.025, 0.23), soleMat, x, 0.012, 0.04));
    });

    scene.add(human);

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
      [...allMaterials, pedestalMat, eyeMat].forEach((mat) => mat.dispose());
      renderer.dispose();
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update shirt color via ref
  useEffect(() => {
    if (shirtMatRef.current) {
      shirtMatRef.current.color.set(shirtColor);
    }
  }, [shirtColor]);

  // Update pants color via ref
  useEffect(() => {
    if (pantsMatRef.current) {
      pantsMatRef.current.color.set(pantsColor);
    }
  }, [pantsColor]);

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
  }, [wireframe]);

  // Update autoRotate via ref
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
      controlsRef.current.autoRotateSpeed = 2.0;
    }
  }, [autoRotate]);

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
          <span>Casual Male</span>
        </div>
        <div className="info-row">
          <span>View:</span>
          <span>Full 360°</span>
        </div>

        <div className="control-group">
          <label>পোশাকের রঙ পরিবর্তন</label>
          <div className="color-row">
            <span>শার্ট/জ্যাকেট:</span>
            <input
              type="color"
              value={shirtColor}
              onChange={(e) => setShirtColor(e.target.value)}
            />
          </div>
          <div className="color-row">
            <span>প্যান্ট (Jeans):</span>
            <input
              type="color"
              value={pantsColor}
              onChange={(e) => setPantsColor(e.target.value)}
            />
          </div>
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