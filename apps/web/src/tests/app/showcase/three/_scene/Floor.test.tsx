import ReactThreeTestRenderer from '@react-three/test-renderer';
import { Color, type Mesh, type ShaderMaterial } from 'three';
import { Floor } from '../../../../../app/(app)/showcase/three/_scene/Floor';
import fragmentShader from '../../../../../app/(app)/showcase/three/_scene/shaders/floor.fragment.glsl';
import vertexShader from '../../../../../app/(app)/showcase/three/_scene/shaders/floor.vertex.glsl';

const colors = { primary: new Color('red'), 'muted-foreground': new Color('blue') };

type Renderer = Awaited<ReturnType<typeof ReactThreeTestRenderer.create>>;

const floorMaterial = (renderer: Renderer) =>
  (renderer.scene.findAllByType('Mesh')[0]!.instance as Mesh).material as ShaderMaterial;

describe('Floor', () => {
  it('draws with the two shader files', async () => {
    const renderer = await ReactThreeTestRenderer.create(<Floor colors={colors} />);
    const material = floorMaterial(renderer);

    expect(fragmentShader).toContain('void main');
    expect(material.fragmentShader).toBe(fragmentShader);
    expect(material.vertexShader).toBe(vertexShader);
  });

  it('passes the colors to the shader and follows new ones', async () => {
    const renderer = await ReactThreeTestRenderer.create(<Floor colors={colors} />);
    const { uniforms } = floorMaterial(renderer);

    expect(uniforms.uDotColor!.value).toBe(colors['muted-foreground']);
    expect(uniforms.uGlowColor!.value).toBe(colors.primary);

    const next = { primary: new Color('green'), 'muted-foreground': new Color('white') };
    await renderer.update(<Floor colors={next} />);

    expect(floorMaterial(renderer).uniforms.uDotColor!.value).toBe(next['muted-foreground']);
    expect(floorMaterial(renderer).uniforms.uGlowColor!.value).toBe(next.primary);
  });
});
