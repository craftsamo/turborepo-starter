import { cn } from '@workspace/ui/lib/utils';

/** Faces of each slab, bottom to top so that the upper ones cover the lower ones. */
const slabs = [
  {
    top: 'M40 291 229 366 323 299 144 243Z',
    front: 'M40 291 229 366 229 384 41 307Z',
    side: 'M229 366 323 299 322 315 229 384Z',
  },
  {
    top: 'M36 232 231 297 327 239 143 190Z',
    front: 'M36 232 231 297 230 317 37 249Z',
    side: 'M231 297 327 239 326 256 230 317Z',
  },
  {
    top: 'M32 169 232 224 331 175 142 134Z',
    front: 'M32 169 232 224 232 245 33 187Z',
    side: 'M232 224 331 175 330 193 232 245Z',
  },
  {
    top: 'M58 109 279 155 377 114 171 80Z',
    front: 'M58 109 279 155 279 179 59 128Z',
    side: 'M279 155 377 114 375 134 279 179Z',
  },
] as const;

interface LayerIllustrationProps {
  /** The highlighted slab, 0 at the top. */
  selected?: number;
  className?: string;
}

/**
 * Flat picture of the workspace layer stack. The numbers are the 3D scene's starting camera
 * projected at full canvas height, with the top slab selected, so the picture lines up with the
 * first 3D frame.
 */
export const LayerIllustration = ({ selected = 0, className }: LayerIllustrationProps) => (
  <svg viewBox='0 0 360 448' aria-hidden='true' className={cn('overflow-visible', className)}>
    {slabs.map(({ top, front, side }, index) => (
      <g
        key={top}
        strokeLinejoin='round'
        strokeWidth={2}
        className={
          index === slabs.length - 1 - selected
            ? 'fill-primary stroke-primary'
            : 'fill-secondary stroke-border'
        }
      >
        <path d={top} />
        <path d={front} />
        <path d={side} />
        <path d={front} className='fill-black/6 stroke-none' />
        <path d={side} className='fill-black/14 stroke-none' />
      </g>
    ))}
  </svg>
);
