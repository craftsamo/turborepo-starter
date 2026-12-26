import type { ReactNode } from 'react';
import { Container, Screen, VStack } from '@/components';

/** A page of the dashboard: the scroll region and the column of its content. */
export const DashboardPage = ({ children }: { children: ReactNode }) => (
  <Screen>
    <VStack asChild gap={8}>
      <Container className='pt-8 pb-6 sm:gap-10 sm:pb-10'>{children}</Container>
    </VStack>
  </Screen>
);
