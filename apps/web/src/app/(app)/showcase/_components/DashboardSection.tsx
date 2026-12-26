import Link from 'next/link';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '@workspace/ui/components/item';
import { Container, Heading, Section, Text, VStack } from '@/components';

const pages = [
  { name: 'Overview', href: '/dashboard', detail: 'How the last month went' },
  { name: 'Orders', href: '/dashboard/orders', detail: 'A list beside each order in full' },
  { name: 'Settings', href: '/dashboard/settings', detail: 'A form beside what it changes' },
] as const;

/** Leads to the dashboard, which has chrome of its own. */
export const DashboardSection = () => (
  <Section id='dashboard' className='justify-center py-8 sm:py-24'>
    <Container>
      <div className='grid items-center gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16'>
        <VStack gap={6}>
          <VStack gap={4}>
            <Text variant='eyebrow' className='font-mono uppercase tracking-widest'>
              Dashboard / 04
            </Text>
            <Heading as='h2' level={2}>
              A back office that says what it sees.
            </Heading>
            <Text variant='muted' measure='prose'>
              Order management for a small store, with a sidebar on wide screens. Every page opens
              with a sentence worked out from its data. The data is a sample and there is no
              sign-in.
            </Text>
          </VStack>
          <Button asChild className='w-full sm:w-fit'>
            <Link href='/dashboard' prefetch={false}>
              Open the dashboard
              <ArrowRight />
            </Link>
          </Button>
        </VStack>

        <VStack asChild gap={3} className='rounded-xl border bg-card p-4 shadow-sm sm:p-8'>
          <ul>
            {pages.map(({ name, href, detail }) => (
              <li key={name}>
                <Item asChild variant='outline' size='sm' className='bg-background'>
                  <Link href={href} prefetch={false}>
                    <ItemContent>
                      <ItemTitle>{name}</ItemTitle>
                      <ItemDescription>{detail}</ItemDescription>
                    </ItemContent>
                    <ItemActions>
                      <ChevronRight className='size-4 text-muted-foreground' />
                    </ItemActions>
                  </Link>
                </Item>
              </li>
            ))}
          </ul>
        </VStack>
      </div>
    </Container>
  </Section>
);
