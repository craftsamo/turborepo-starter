import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { Container, Heading, HStack, Section, Text, VStack } from '@/components';
import { appChain } from '@/config/chain';

const steps = [
  { name: 'Find', detail: 'Wallets in this browser' },
  { name: 'Connect', detail: 'Or reopen in a wallet app' },
  { name: 'Read', detail: 'Balances, on the server' },
  { name: 'Send', detail: `A contract call on ${appChain.name}` },
] as const;

/** Leads to the wallet demo, which has its own page so that this one loads no wallet code. */
export const WalletSection = () => (
  <Section id='wallet' className='justify-center py-8 sm:py-24'>
    <Container>
      <div className='grid items-center gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16'>
        <VStack gap={6}>
          <VStack gap={4}>
            <Text variant='eyebrow' className='font-mono uppercase tracking-widest'>
              Wallet &amp; contracts / 04
            </Text>
            <Heading as='h2' level={2}>
              From wallet to chain.
            </Heading>
            <Text variant='muted' measure='prose'>
              Connect an injected EVM wallet and call a contract. The chain is read on the server,
              so a provider key never reaches the browser.
            </Text>
          </VStack>
          <Button asChild className='w-full sm:w-fit'>
            <Link href='/showcase/wallet'>
              Open wallet demo
              <ArrowRight />
            </Link>
          </Button>
        </VStack>

        <VStack asChild gap={3} className='rounded-xl border bg-card p-4 shadow-sm sm:p-8'>
          <ol>
            {steps.map((step, index) => (
              <HStack
                asChild
                key={step.name}
                justify='between'
                className='w-full rounded-lg border bg-background p-3 sm:p-4'
              >
                <li>
                  <HStack gap={3}>
                    <span className='font-mono text-xs text-muted-foreground'>0{index + 1}</span>
                    <span className='font-mono text-sm font-semibold'>{step.name}</span>
                  </HStack>
                  <span className='text-right text-sm text-muted-foreground'>{step.detail}</span>
                </li>
              </HStack>
            ))}
          </ol>
        </VStack>
      </div>
    </Container>
  </Section>
);
