'use client';

import { useMemo, useRef, useState } from 'react';
import { RoundedBox, useCursor } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import { Vector3, type Color, type Group, type Mesh } from 'three';
import { useReducedMotion } from '@/components/Scene';
import { useCanvasOnScreen, useSceneAnimation } from '@/components/Scene/canvas';
import { layers, type LayerPath } from '../_components/layers';

/** Width, height and depth of a slab, in scene units. */
const SLAB_SIZE: [number, number, number] = [2.6, 0.2, 1.8];
const SLAB_RADIUS = 0.08;
/** Distance between the centers of neighboring slabs. */
const SPACING = { expanded: 0.72, collapsed: 0.26 };
/** Height of the stack's middle above the floor. */
const MIDDLE = 1.43;
/** How far the selected slab slides out of the stack along +x. */
const SLIDE = 0.45;
/** Easing rate of a moving slab, per second. */
const EASE_RATE = 8;
/** Distance to the target at which a slab counts as arrived. */
const ARRIVAL_DISTANCE = 0.001;
/** Radians per second. */
const TURN_SPEED = 0.25;
/** Pointer travel (px) up to which a release still counts as a click. */
const CLICK_TOLERANCE = 4;
/** Share of the primary color mixed into a hovered slab. */
const HOVER_MIX = 0.2;

interface LayerStackProps {
  selected: LayerPath;
  expanded: boolean;
  /** Whether the stack keeps turning by itself. */
  turning: boolean;
  colors: Record<'primary' | 'secondary', Color>;
  onSelect: (path: LayerPath) => void;
}

interface LayerSlabProps extends Pick<LayerStackProps, 'expanded' | 'colors' | 'onSelect'> {
  path: LayerPath;
  /** Place in the stack, 0 at the top. */
  index: number;
  selected: boolean;
}

const slabHeight = (index: number, spacing: number) =>
  MIDDLE + ((layers.length - 1) / 2 - index) * spacing;

const LayerSlab = ({ path, index, selected, expanded, colors, onSelect }: LayerSlabProps) => {
  const ref = useRef<Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const reducedMotion = useReducedMotion();
  const height = slabHeight(index, expanded ? SPACING.expanded : SPACING.collapsed);
  const target = useMemo(() => new Vector3(selected ? SLIDE : 0, height, 0), [selected, height]);
  // The first target, kept: from then on the animation moves the slab, never a render.
  const [initialPosition] = useState(target);
  const hoverColor = useMemo(
    () => colors.secondary.clone().lerp(colors.primary, HOVER_MIX),
    [colors],
  );

  useCursor(hovered);
  useSceneAnimation((delta) => {
    const mesh = ref.current;
    if (!mesh) return false;

    if (!reducedMotion) {
      mesh.position.lerp(target, 1 - Math.exp(-EASE_RATE * delta));
      if (mesh.position.distanceTo(target) > ARRIVAL_DISTANCE) return true;
    }

    mesh.position.copy(target);
    return false;
  });

  return (
    <RoundedBox
      ref={ref}
      name={path}
      args={SLAB_SIZE}
      radius={SLAB_RADIUS}
      position={initialPosition}
      castShadow
      receiveShadow
      onClick={(event: ThreeEvent<MouseEvent>) => {
        // Only the front slab reacts, and releasing an orbit drag also fires a click.
        event.stopPropagation();
        if (event.delta <= CLICK_TOLERANCE) onSelect(path);
      }}
      onPointerOver={(event: ThreeEvent<PointerEvent>) => {
        event.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      <meshStandardMaterial
        roughness={0.6}
        color={selected ? colors.primary : hovered ? hoverColor : colors.secondary}
      />
    </RoundedBox>
  );
};

/** One slab per workspace layer, in the order of `layers` from the top. */
export const LayerStack = ({ selected, expanded, turning, colors, onSelect }: LayerStackProps) => {
  const ref = useRef<Group>(null);
  const onScreen = useCanvasOnScreen();

  useSceneAnimation((delta) => {
    if (!ref.current || !turning || !onScreen) return false;

    ref.current.rotation.y += TURN_SPEED * delta;
    return true;
  });

  return (
    <group ref={ref}>
      {layers.map(({ path }, index) => (
        <LayerSlab
          key={path}
          path={path}
          index={index}
          selected={path === selected}
          expanded={expanded}
          colors={colors}
          onSelect={onSelect}
        />
      ))}
    </group>
  );
};
