// three's shared helpers: saturate() and pow2().
#include <common>

uniform vec3 uDotColor;
uniform vec3 uGlowColor;

varying vec2 vPlane;

const float DOT_SPACING = 0.36;
const float DOT_RADIUS = 0.022;
const float DOT_FADE_START = 1.2;
const float DOT_FADE_END = 3.8;
const float GLOW_RADIUS = 2.6;
const float GLOW_OPACITY = 0.3;

void main() {
  float fromCenter = length(vPlane);

  // Distance to the nearest grid point, its edge softened over about a pixel.
  vec2 cell = mod(vPlane + 0.5 * DOT_SPACING, DOT_SPACING) - 0.5 * DOT_SPACING;
  float softness = fwidth(fromCenter);
  float dotMask = 1.0 - smoothstep(DOT_RADIUS - softness, DOT_RADIUS + softness, length(cell));
  float dotOpacity = dotMask * (1.0 - smoothstep(DOT_FADE_START, DOT_FADE_END, fromCenter));

  float glowOpacity = GLOW_OPACITY * pow2(saturate(1.0 - fromCenter / GLOW_RADIUS));

  gl_FragColor = vec4(mix(uGlowColor, uDotColor, dotMask), max(dotOpacity, glowOpacity));

  // Uniform colors are linear; this converts the result to the canvas color space.
  #include <colorspace_fragment>
}
