'use client';

/** An invisible plane that catches the stack's shadow. */
export const Floor = () => (
  <mesh rotation-x={-Math.PI / 2} receiveShadow>
    <planeGeometry args={[8, 8]} />
    <shadowMaterial opacity={0.12} />
  </mesh>
);
