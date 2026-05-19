import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

const CELL_SPACING = 0.92;
const COMPLETED_CUBE_SIZE = 0.94;
const DRAFT_CUBE_SIZE = 0.72;
const MODEL_CENTER = 3.5;

function buildVoxels(completedLayerEntries, activeLayer, activeLayerIndex, board) {
  const placed = [];

  completedLayerEntries.forEach(({ layer, index }) => {
    layer.grid.forEach((row, y) => {
      row.split("").forEach((cell, x) => {
        if (cell === "1") placed.push({ x, y, z: index, color: layer.color, solid: true });
      });
    });
  });

  if (!completedLayerEntries.some(({ index }) => index === activeLayerIndex)) {
    board.forEach((row, y) => {
      row.forEach((cell, x) => {
        if (cell === 1) {
          placed.push({
            x,
            y,
            z: activeLayerIndex,
            color: activeLayer.color,
            solid: false,
          });
        }
      });
    });
  }

  return placed;
}

export function VoxelPreview({ completedLayerEntries, activeLayer, activeLayerIndex, board }) {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const rendererRef = useRef(null);
  const cameraRef = useRef(null);
  const groupRef = useRef(null);
  const frameRef = useRef(null);
  const dragRef = useRef(null);

  const voxels = useMemo(
    () => buildVoxels(completedLayerEntries, activeLayer, activeLayerIndex, board),
    [activeLayer, activeLayerIndex, board, completedLayerEntries],
  );

  useEffect(() => {
    const mount = mountRef.current;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#f8fafb");

    const camera = new THREE.PerspectiveCamera(34, mount.clientWidth / mount.clientHeight, 0.1, 100);
    camera.position.set(8, 8.6, 11);
    camera.lookAt(0, 2.4, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = true;
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight("#ffffff", "#aeb8bf", 2.1));
    const key = new THREE.DirectionalLight("#ffffff", 2.5);
    key.position.set(5, 9, 6);
    key.castShadow = true;
    scene.add(key);

    const group = new THREE.Group();
    group.rotation.set(-0.18, -0.62, 0);
    scene.add(group);

    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(8.1, 0.18, 8.1),
      new THREE.MeshStandardMaterial({ color: "#dfe7e8", roughness: 0.7 }),
    );
    plate.position.y = -0.34;
    plate.receiveShadow = true;
    scene.add(plate);

    sceneRef.current = scene;
    rendererRef.current = renderer;
    cameraRef.current = camera;
    groupRef.current = group;

    const render = () => {
      renderer.render(scene, camera);
      frameRef.current = requestAnimationFrame(render);
    };
    render();

    const startDrag = (event) => {
      event.preventDefault();
      mount.setPointerCapture(event.pointerId);
      dragRef.current = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        rotationX: group.rotation.x,
        rotationY: group.rotation.y,
      };
    };

    const moveDrag = (event) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;

      const deltaX = event.clientX - drag.x;
      const deltaY = event.clientY - drag.y;
      group.rotation.y = drag.rotationY + deltaX * 0.01;
      group.rotation.x = THREE.MathUtils.clamp(drag.rotationX + deltaY * 0.006, -0.9, 0.35);
    };

    const endDrag = (event) => {
      if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
      if (mount.hasPointerCapture(event.pointerId)) mount.releasePointerCapture(event.pointerId);
    };

    mount.addEventListener("pointerdown", startDrag);
    mount.addEventListener("pointermove", moveDrag);
    mount.addEventListener("pointerup", endDrag);
    mount.addEventListener("pointercancel", endDrag);

    const resize = () => {
      renderer.setSize(mount.clientWidth, mount.clientHeight);
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", resize);

    return () => {
      cancelAnimationFrame(frameRef.current);
      window.removeEventListener("resize", resize);
      mount.removeEventListener("pointerdown", startDrag);
      mount.removeEventListener("pointermove", moveDrag);
      mount.removeEventListener("pointerup", endDrag);
      mount.removeEventListener("pointercancel", endDrag);
      scene.traverse((object) => {
        object.geometry?.dispose();
        if (Array.isArray(object.material)) {
          object.material.forEach((material) => material.dispose());
        } else {
          object.material?.dispose();
        }
      });
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, []);

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;

    group.clear();
    const completedGeometry = new THREE.BoxGeometry(
      COMPLETED_CUBE_SIZE,
      COMPLETED_CUBE_SIZE,
      COMPLETED_CUBE_SIZE,
    );
    const draftGeometry = new THREE.BoxGeometry(DRAFT_CUBE_SIZE, DRAFT_CUBE_SIZE, DRAFT_CUBE_SIZE);
    const completedEdgeGeometry = new THREE.EdgesGeometry(completedGeometry);
    const draftEdgeGeometry = new THREE.EdgesGeometry(draftGeometry);

    voxels.forEach((voxel) => {
      const geometry = voxel.solid ? completedGeometry : draftGeometry;
      const edgeGeometry = voxel.solid ? completedEdgeGeometry : draftEdgeGeometry;
      const cubeSize = voxel.solid ? COMPLETED_CUBE_SIZE : DRAFT_CUBE_SIZE;
      const material = new THREE.MeshStandardMaterial({
        color: voxel.color,
        roughness: 0.54,
        metalness: 0.02,
        transparent: !voxel.solid,
        opacity: voxel.solid ? 1 : 0.56,
      });
      const cube = new THREE.Mesh(geometry, material);
      cube.position.set(
        (voxel.x - MODEL_CENTER) * CELL_SPACING,
        voxel.z * CELL_SPACING + cubeSize / 2,
        (voxel.y - MODEL_CENTER) * CELL_SPACING,
      );
      cube.castShadow = true;
      cube.receiveShadow = true;
      group.add(cube);

      const edges = new THREE.LineSegments(
        edgeGeometry,
        new THREE.LineBasicMaterial({ color: "#000000", transparent: true, opacity: 0.15 }),
      );
      edges.position.copy(cube.position);
      group.add(edges);
    });

    return () => {
      group.traverse((object) => {
        object.geometry?.dispose();
        if (Array.isArray(object.material)) {
          object.material.forEach((material) => material.dispose());
        } else {
          object.material?.dispose();
        }
      });
      completedGeometry.dispose();
      draftGeometry.dispose();
      completedEdgeGeometry.dispose();
      draftEdgeGeometry.dispose();
    };
  }, [voxels]);

  return <div className="model-canvas" ref={mountRef} aria-label="3D voxel model preview" />;
}
