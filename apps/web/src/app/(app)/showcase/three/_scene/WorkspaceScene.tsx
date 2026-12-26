'use client';

import { useState, type ComponentProps } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useReducedMotion } from '@/components/Scene';
import { SceneCanvas, useSceneColors } from '@/components/Scene/canvas';
import { Floor } from './Floor';
import { LayerStack } from './LayerStack';

const CAMERA: ComponentProps<typeof SceneCanvas>['camera'] = {
  position: [5.2, 4.6, 6.6],
  fov: 30,
};

const COLOR_TOKENS = ['primary', 'secondary', 'muted-foreground'] as const;

type WorkspaceSceneProps = Omit<ComponentProps<typeof LayerStack>, 'colors'>;

const SceneContents = ({ selected, expanded, turning, onSelect }: WorkspaceSceneProps) => {
  const colors = useSceneColors(COLOR_TOKENS);
  const reducedMotion = useReducedMotion();
  const [dragging, setDragging] = useState(false);

  return (
    <>
      {/* Ambient and direct light add up to about 1 on a slab's top face (three divides by π), so
          the slabs show the token colors. */}
      <ambientLight intensity={2.1} />
      <directionalLight
        castShadow
        position={[2.5, 6, 3.5]}
        intensity={1.3}
        shadow-mapSize={[1024, 1024]}
        shadow-radius={4}
      >
        <orthographicCamera attach='shadow-camera' args={[-3, 3, 3, -3, 1, 12]} />
      </directionalLight>
      <LayerStack
        selected={selected}
        expanded={expanded}
        turning={turning && !dragging}
        colors={colors}
        onSelect={onSelect}
      />
      <Floor colors={colors} />
      {/* Zoom stays off so the wheel scrolls the page. Damping lets the view glide on after a
          drag. */}
      <OrbitControls
        target={[0, 1.3, 0]}
        enableDamping={!reducedMotion}
        enablePan={false}
        enableZoom={false}
        minPolarAngle={Math.PI / 4}
        maxPolarAngle={Math.PI / 2.1}
        onStart={() => setDragging(true)}
        onEnd={() => setDragging(false)}
      />
    </>
  );
};

export const WorkspaceScene = (props: WorkspaceSceneProps) => (
  <SceneCanvas
    label={`Workspace layers as a stack of slabs, ${props.selected} highlighted`}
    camera={CAMERA}
  >
    <SceneContents {...props} />
  </SceneCanvas>
);
