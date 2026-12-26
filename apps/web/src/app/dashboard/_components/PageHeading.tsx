import { Heading, Text, VStack } from '@/components';

interface PageHeadingProps {
  /** Which page this is, and what part of the data it shows. */
  eyebrow: string;
  /** What that data says, as a sentence. */
  title: string;
}

/**
 * The heading of a page of the dashboard. It is read out when it changes, since then
 * the reader has asked the page something else.
 */
export const PageHeading = ({ eyebrow, title }: PageHeadingProps) => (
  <VStack gap={1}>
    <Text variant='eyebrow' className='font-mono uppercase tracking-widest'>
      {eyebrow}
    </Text>
    <Heading level={2} as='h1' className='max-w-[26ch] text-balance'>
      <span aria-live='polite'>{title}</span>
    </Heading>
  </VStack>
);
