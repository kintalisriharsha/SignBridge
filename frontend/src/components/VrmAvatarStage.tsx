import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRM, VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';

interface VrmAvatarStageProps {
  captionText: string;
  isSigning: boolean;
  avatarSpeed: number;
  replayTrigger: number;
}

type Vec3Tuple = [number, number, number];

interface SigningPose {
  leftUpperArm: Vec3Tuple;
  leftLowerArm: Vec3Tuple;
  leftHand: Vec3Tuple;
  rightUpperArm: Vec3Tuple;
  rightLowerArm: Vec3Tuple;
  rightHand: Vec3Tuple;
  head: Vec3Tuple;
  spine: Vec3Tuple;
  fingerCurl: number;
}

// Raised-hands waist-up base pose facing the viewer (+Z)
const REST_POSE: SigningPose = {
  leftUpperArm: [-0.4, -0.2, -0.9],
  leftLowerArm: [1.35, -0.6, 1.75],
  leftHand: [0.0, 0.0, 0.45],
  rightUpperArm: [-0.4, 0.2, 0.9],
  rightLowerArm: [1.35, 0.6, -1.75],
  rightHand: [0.0, 0.0, -0.45],
  head: [0.0, 0.0, 0.0],
  spine: [0.02, 0.0, 0.0],
  fingerCurl: 0.12,
};

const SIGN_KEYFRAMES: SigningPose[] = [
  REST_POSE,
  {
    // Open welcoming gesture inward toward chest
    leftUpperArm: [-0.45, -0.32, -0.98],
    leftLowerArm: [1.25, -0.78, 1.65],
    leftHand: [0.15, 0.18, 0.35],
    rightUpperArm: [-0.45, 0.32, 0.98],
    rightLowerArm: [1.25, 0.78, -1.65],
    rightHand: [0.15, -0.18, -0.35],
    head: [0.04, 0.03, 0.02],
    spine: [0.03, 0.0, 0.0],
    fingerCurl: 0.08,
  },
  {
    // Expressive question / emphasis gesture
    leftUpperArm: [-0.36, -0.15, -0.84],
    leftLowerArm: [1.38, -0.5, 1.82],
    leftHand: [-0.1, -0.1, 0.52],
    rightUpperArm: [-0.52, 0.28, 0.82],
    rightLowerArm: [1.45, 0.65, -1.88],
    rightHand: [0.18, -0.2, -0.32],
    head: [-0.03, -0.05, -0.03],
    spine: [0.01, -0.03, 0.0],
    fingerCurl: 0.22,
  },
  {
    // Directional / conversational gesture
    leftUpperArm: [-0.42, -0.26, -1.04],
    leftLowerArm: [1.18, -0.72, 1.58],
    leftHand: [0.1, 0.12, 0.3],
    rightUpperArm: [-0.34, 0.16, 0.78],
    rightLowerArm: [1.4, 0.45, -1.85],
    rightHand: [-0.08, 0.22, -0.55],
    head: [0.02, 0.06, 0.02],
    spine: [0.02, 0.03, 0.0],
    fingerCurl: 0.16,
  },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpVec3(a: Vec3Tuple, b: Vec3Tuple, t: number): Vec3Tuple {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

function lerpPose(a: SigningPose, b: SigningPose, t: number): SigningPose {
  return {
    leftUpperArm: lerpVec3(a.leftUpperArm, b.leftUpperArm, t),
    leftLowerArm: lerpVec3(a.leftLowerArm, b.leftLowerArm, t),
    leftHand: lerpVec3(a.leftHand, b.leftHand, t),
    rightUpperArm: lerpVec3(a.rightUpperArm, b.rightUpperArm, t),
    rightLowerArm: lerpVec3(a.rightLowerArm, b.rightLowerArm, t),
    rightHand: lerpVec3(a.rightHand, b.rightHand, t),
    head: lerpVec3(a.head, b.head, t),
    spine: lerpVec3(a.spine, b.spine, t),
    fingerCurl: lerp(a.fingerCurl, b.fingerCurl, t),
  };
}

function smoothStep(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
}

const LEFT_FINGER_BONES = [
  'leftIndexProximal',
  'leftIndexIntermediate',
  'leftMiddleProximal',
  'leftMiddleIntermediate',
  'leftRingProximal',
  'leftRingIntermediate',
  'leftLittleProximal',
  'leftLittleIntermediate',
] as const;

const RIGHT_FINGER_BONES = [
  'rightIndexProximal',
  'rightIndexIntermediate',
  'rightMiddleProximal',
  'rightMiddleIntermediate',
  'rightRingProximal',
  'rightRingIntermediate',
  'rightLittleProximal',
  'rightLittleIntermediate',
] as const;

function applyVrmPose(vrm: VRM, pose: SigningPose): void {
  const humanoid = vrm.humanoid;
  if (!humanoid) return;

  const setRot = (
    boneName: Parameters<typeof humanoid.getNormalizedBoneNode>[0],
    rot: Vec3Tuple
  ) => {
    const node = humanoid.getNormalizedBoneNode(boneName);
    if (node) {
      node.rotation.set(rot[0], rot[1], rot[2]);
    }
  };

  setRot('leftUpperArm', pose.leftUpperArm);
  setRot('leftLowerArm', pose.leftLowerArm);
  setRot('leftHand', pose.leftHand);
  setRot('rightUpperArm', pose.rightUpperArm);
  setRot('rightLowerArm', pose.rightLowerArm);
  setRot('rightHand', pose.rightHand);
  setRot('head', pose.head);
  setRot('spine', pose.spine);

  for (const finger of LEFT_FINGER_BONES) {
    const node = humanoid.getNormalizedBoneNode(finger);
    if (node) {
      node.rotation.z = pose.fingerCurl;
    }
  }
  for (const finger of RIGHT_FINGER_BONES) {
    const node = humanoid.getNormalizedBoneNode(finger);
    if (node) {
      node.rotation.z = -pose.fingerCurl;
    }
  }
}

export function VrmAvatarStage({
  captionText,
  isSigning,
  avatarSpeed,
  replayTrigger,
}: VrmAvatarStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [loadProgress, setLoadProgress] = useState<number>(0);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const animStateRef = useRef({
    isSigning,
    avatarSpeed,
    activeBurstUntil: 0,
    captionSeed: 0,
  });

  useEffect(() => {
    animStateRef.current.isSigning = isSigning;
    animStateRef.current.avatarSpeed = avatarSpeed;
    if (isSigning || replayTrigger > 0) {
      animStateRef.current.activeBurstUntil = performance.now() + 3400;
    }
    let hash = 0;
    for (let i = 0; i < captionText.length; i += 1) {
      hash = (hash * 31 + captionText.charCodeAt(i)) % 997;
    }
    animStateRef.current.captionSeed = hash;
  }, [captionText, isSigning, avatarSpeed, replayTrigger]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setLoadError('3D WebGL view is unavailable in this browser.');
      return;
    }

    const width = Math.max(300, container.clientWidth);
    const height = Math.max(260, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Waist-up portrait camera framing (+Z facing viewer) with generous top and bottom headroom
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 20);
    camera.position.set(0, 1.36, 1.76);
    camera.lookAt(0, 1.33, 0.02);

    // Calm three-point studio lighting against dark navy stage
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.65);
    keyLight.position.set(1.2, 2.2, 2.4);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.65);
    fillLight.position.set(-1.6, 1.4, 1.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x5eead4, 0.85);
    rimLight.position.set(0.0, 2.1, -2.0);
    scene.add(rimLight);

    let currentVrm: VRM | null = null;
    let disposed = false;

    const loader = new GLTFLoader();
    loader.register((parser) => new VRMLoaderPlugin(parser));

    loader.load(
      '/models/avatar.vrm',
      (gltf) => {
        if (disposed) return;

        const vrm = gltf.userData.vrm as VRM | undefined;
        if (!vrm) {
          setLoadError('Could not initialize VRM avatar data.');
          return;
        }

        VRMUtils.removeUnnecessaryVertices(gltf.scene);
        VRMUtils.combineSkeletons(gltf.scene);
        if (vrm.meta?.metaVersion === '0') {
          VRMUtils.rotateVRM0(vrm);
        }

        vrm.scene.traverse((obj) => {
          obj.frustumCulled = false;
        });

        applyVrmPose(vrm, REST_POSE);
        vrm.expressionManager?.setValue('happy', 0.22);
        vrm.update(0);

        scene.add(vrm.scene);
        currentVrm = vrm;
        setIsLoaded(true);
      },
      (progress) => {
        if (progress.total > 0) {
          setLoadProgress(Math.round((progress.loaded / progress.total) * 100));
        }
      },
      () => {
        if (!disposed) {
          setLoadError('Could not load 3D avatar model (/models/avatar.vrm).');
        }
      }
    );

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextWidth = Math.max(300, entry.contentRect.width);
      const nextHeight = Math.max(260, entry.contentRect.height);
      camera.aspect = nextWidth / nextHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(nextWidth, nextHeight);
    });
    resizeObserver.observe(container);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      const now = performance.now();

      if (currentVrm) {
        const { isSigning: signingNow, avatarSpeed: speed, activeBurstUntil, captionSeed } =
          animStateRef.current;
        const isActive = signingNow || now < activeBurstUntil;
        const tSec = now * 0.001 * speed;

        let pose = REST_POSE;
        if (!prefersReducedMotion) {
          if (isActive) {
            const cycle = (tSec * 1.4 + captionSeed * 0.13) % SIGN_KEYFRAMES.length;
            const idxA = Math.floor(cycle);
            const idxB = (idxA + 1) % SIGN_KEYFRAMES.length;
            const blend = smoothStep(cycle - idxA);
            pose = lerpPose(SIGN_KEYFRAMES[idxA], SIGN_KEYFRAMES[idxB], blend);
          } else {
            const idleMix = (Math.sin(tSec * 1.15) + 1) * 0.14;
            pose = lerpPose(REST_POSE, SIGN_KEYFRAMES[1], idleMix);
          }

          // Natural blinking cycle
          const blinkCycle = (now % 4200) / 4200;
          const blinkValue = blinkCycle > 0.96 ? Math.sin(((blinkCycle - 0.96) / 0.04) * Math.PI) : 0;
          currentVrm.expressionManager?.setValue('blink', blinkValue);
          currentVrm.expressionManager?.setValue('happy', isActive ? 0.34 : 0.2);
        }

        applyVrmPose(currentVrm, pose);
        currentVrm.update(delta);
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      if (currentVrm) {
        VRMUtils.deepDispose(currentVrm.scene);
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={`Three.js 3D human avatar signing: ${captionText}`}
      className="relative h-full w-full"
    >
      {!isLoaded && !loadError && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 px-4 text-center">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-slate-500 border-t-teal-400" />
          <p className="text-base font-medium text-slate-200">
            Loading 3D sign avatar{loadProgress > 0 ? ` (${loadProgress}%)` : '...'}
          </p>
        </div>
      )}

      {loadError && (
        <div className="absolute inset-0 flex items-center justify-center px-6 text-center">
          <p className="max-w-md rounded-[12px] border border-slate-700 bg-slate-900/80 px-4 py-3 text-base text-slate-200">
            {loadError}
          </p>
        </div>
      )}
    </div>
  );
}
