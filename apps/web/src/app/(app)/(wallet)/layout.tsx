import type { LayoutProps } from '@workspace/types/web';
import { WalletProvider } from '@/components/Wallet';

/**
 * Layout of the routes that use a wallet. It holds the connection, so it survives moving between
 * them; pages outside the group load no wallet code and never touch the browser's wallet.
 * @param {LayoutProps} props - The layout properties.
 */
export default async function WalletLayout(props: LayoutProps) {
  return <WalletProvider>{props.children}</WalletProvider>;
}
