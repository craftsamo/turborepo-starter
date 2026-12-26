import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { Container, Heading, Screen, Section, Text, VStack } from '@/components';
import { WorkspaceExplorer } from './_components';

export const metadata: Metadata = {
  title: '3D Workspace',
  description:
    'A React Three Fiber scene that follows the theme and shares its state with the interface around it.',
};

export default async function ThreePage() {
  return (
    <Screen smooth hideScrollbar>
      <Section className='grow justify-center py-8 sm:py-12'>
        <Container>
          <VStack className='gap-6 sm:gap-8'>
            <VStack gap={4}>
              <Text variant='eyebrow' className='font-mono uppercase tracking-widest'>
                three.js / React Three Fiber
              </Text>
              <Heading>See the workspace in depth.</Heading>
              <Text variant='lead' measure='prose'>
                Each slab is a layer of this monorepo. Drag to look around the stack, and select a
                layer in the scene or in the list.
              </Text>
            </VStack>

            <WorkspaceExplorer />

            <Button asChild variant='outline' className='w-fit'>
              <Link href='/showcase'>
                <ArrowLeft />
                Back to showcase
              </Link>
            </Button>
          </VStack>
        </Container>
      </Section>
    </Screen>
  );
}
