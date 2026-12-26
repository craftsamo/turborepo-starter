'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { ChevronsDownUp, ChevronsUpDown, Pause, Play } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { cn } from '@workspace/ui/lib/utils';
import { HStack, Text, VStack } from '@/components';
import { SceneFrame, useReducedMotion } from '@/components/Scene';
// From its file: the barrel would pull the other demos into this bundle.
import { LayerIllustration } from '../../_components/LayerIllustration';
import { layers, type LayerPath } from './layers';

const WorkspaceScene = dynamic(
  () => import('../_scene/WorkspaceScene').then((module) => module.WorkspaceScene),
  { ssr: false },
);

/**
 * The layer list and the 3D stack, sharing one selection. The scene is a second view of the list:
 * it loads after the page, and all it does except looking around also works from the controls
 * beside it.
 */
export const WorkspaceExplorer = () => {
  const [selected, setSelected] = useState<LayerPath>('apps/web');
  const [expanded, setExpanded] = useState(true);
  const [rotationChoice, setRotationChoice] = useState<boolean | null>(null);
  const [sceneFailed, setSceneFailed] = useState(false);
  const reducedMotion = useReducedMotion();
  const turning = rotationChoice ?? !reducedMotion;
  const selectedIndex = layers.findIndex((layer) => layer.path === selected);
  const selectedLayer = layers[selectedIndex];

  return (
    <div className='grid gap-4 lg:grid-cols-[1.4fr_1fr] lg:gap-6'>
      <SceneFrame
        className='h-80 rounded-xl border bg-card shadow-sm sm:h-96'
        placeholder={<LayerIllustration selected={selectedIndex} className='size-full' />}
        notice='The 3D view is not available in this browser. Pick a layer from the list instead.'
        onError={() => setSceneFailed(true)}
      >
        <WorkspaceScene
          selected={selected}
          expanded={expanded}
          turning={turning}
          onSelect={setSelected}
        />
      </SceneFrame>

      <VStack className='gap-0 overflow-hidden rounded-xl border bg-card shadow-sm'>
        <ul aria-label='Workspace layers' className='w-full'>
          {layers.map(({ path }, index) => {
            const active = path === selected;
            return (
              <li key={path} className='border-b'>
                <button
                  type='button'
                  aria-pressed={active}
                  onClick={() => setSelected(path)}
                  className={cn(
                    'flex w-full items-center gap-4 px-5 py-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                    active ? 'bg-muted' : 'hover:bg-muted/60',
                  )}
                >
                  <span aria-hidden='true' className='font-mono text-xs text-muted-foreground'>
                    0{index + 1}
                  </span>
                  <span className={cn('font-mono text-sm font-semibold', active && 'text-primary')}>
                    {path}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <VStack gap={1} role='status' className='min-h-28 w-full flex-1 px-5 py-4'>
          <p className='font-semibold'>{selectedLayer?.title}</p>
          <Text variant='muted' className='text-sm leading-6'>
            {selectedLayer?.description}
          </Text>
        </VStack>

        {!sceneFailed && (
          <HStack gap={2} wrap className='w-full border-t bg-muted/40 px-5 py-3'>
            <Button variant='outline' size='sm' onClick={() => setExpanded(!expanded)}>
              {expanded ? (
                <ChevronsDownUp aria-hidden='true' />
              ) : (
                <ChevronsUpDown aria-hidden='true' />
              )}
              {expanded ? 'Collapse' : 'Expand'}
            </Button>
            <Button variant='outline' size='sm' onClick={() => setRotationChoice(!turning)}>
              {turning ? <Pause aria-hidden='true' /> : <Play aria-hidden='true' />}
              {turning ? 'Pause' : 'Rotate'}
            </Button>
          </HStack>
        )}
      </VStack>
    </div>
  );
};
