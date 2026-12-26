import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Wallet } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { Container, Heading, HStack, Screen, Section, Text, VStack } from '@/components';
import { appChain } from '@/config/chain';
import { WalletDemo } from './_components';

export const metadata: Metadata = {
  title: 'Wallet',
  description: `Connect an injected EVM wallet, read balances through the server and call a contract on ${appChain.name}.`,
};

export default async function WalletPage() {
  return (
    <Screen smooth hideScrollbar>
      {/* Aligned to the top: the card's height follows the wallet, and a centered page would jump. */}
      <Section className='grow py-12 sm:py-28'>
        <Container>
          <div className='grid items-start gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16'>
            <VStack gap={6}>
              <VStack gap={4}>
                <HStack
                  gap={2}
                  className='font-mono text-xs uppercase tracking-widest text-primary'
                >
                  <Wallet className='size-4' aria-hidden='true' />
                  Injected EVM wallet
                </HStack>
                <Heading>Bring your own wallet.</Heading>
                <Text variant='lead' measure='prose'>
                  The page finds the wallets in this browser and connects the one you pick. Once
                  connected, it reads your balances through the server and sends a transaction on{' '}
                  {appChain.name}.
                </Text>
              </VStack>

              <Button asChild variant='outline' className='w-fit'>
                <Link href='/showcase'>
                  <ArrowLeft />
                  Back to showcase
                </Link>
              </Button>
            </VStack>

            <WalletDemo />
          </div>
        </Container>
      </Section>
    </Screen>
  );
}
