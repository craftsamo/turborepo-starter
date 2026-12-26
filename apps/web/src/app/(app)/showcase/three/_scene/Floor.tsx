'use client';

import { useMemo } from 'react';
import type { Color } from 'three';
import fragmentShader from './shaders/floor.fragment.glsl';
import vertexShader from './shaders/floor.vertex.glsl';

/** Width and depth of the floor; the shader fades out before the edge. */
const FLOOR_SIZE = 8;
/** Raises the shadow plane, which would otherwise flicker against the dotted one. */
const SHADOW_LIFT = 0.002;

interface FloorProps {
  colors: Record<'primary' | 'muted-foreground', Color>;
}

/** A dotted floor with a glow under the stack, which also catches its shadow. */
export const Floor = ({ colors }: FloorProps) => {
  const uniforms = useMemo(
    () => ({
      uDotColor: { value: colors['muted-foreground'] },
      uGlowColor: { value: colors.primary },
    }),
    [colors],
  );

  return (
    <group rotation-x={-Math.PI / 2}>
      <mesh>
        <planeGeometry args={[FLOOR_SIZE, FLOOR_SIZE]} />
        <shaderMaterial
          // three compiles a material once; a new one shows an edited shader while developing.
          key={vertexShader + fragmentShader}
          transparent
          depthWrite={false}
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          uniforms={uniforms}
        />
      </mesh>
      <mesh position-z={SHADOW_LIFT} receiveShadow>
        <planeGeometry args={[FLOOR_SIZE, FLOOR_SIZE]} />
        <shadowMaterial opacity={0.12} />
      </mesh>
    </group>
  );
};
