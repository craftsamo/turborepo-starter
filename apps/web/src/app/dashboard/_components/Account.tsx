import { Avatar, AvatarFallback } from '@workspace/ui/components/avatar';
import { HStack } from '@/components';
import type { User } from '@/types/user';

/** The picture of a person: their initial, until there is a real one. */
export const UserAvatar = ({ name }: Pick<User, 'name'>) => (
  <Avatar role='img' aria-label={`Signed in as ${name}`}>
    <AvatarFallback className='bg-primary/10 font-semibold text-primary dark:bg-primary/25 dark:text-foreground'>
      {name.charAt(0)}
    </AvatarFallback>
  </Avatar>
);

/** Who is signed in. */
export const Account = ({ name, email }: User) => (
  <HStack gap={3} className='min-w-0'>
    <UserAvatar name={name} />
    <div className='min-w-0 flex-1 leading-tight'>
      <p className='truncate text-sm font-medium'>{name}</p>
      <p className='truncate text-xs text-muted-foreground'>{email}</p>
    </div>
  </HStack>
);
