import { useState } from 'react';
import { GameIcon } from './GameIcon';

export type PlayerAvatarProps = {
  avatarUrl?: string | null | undefined;
  username?: string | undefined;
  size?: 'sm' | 'md' | 'lg';
  bgClassName?: string;
  className?: string;
};

const SIZE_CLASSES: Record<NonNullable<PlayerAvatarProps['size']>, string> = {
  sm: 'h-10 w-10 border-[2px]',
  md: 'h-11 w-11 border-[2px]',
  lg: 'h-16 w-16 border-[2.5px]',
};

const ICON_SIZES: Record<NonNullable<PlayerAvatarProps['size']>, 'xs' | 'md' | 'lg'> = {
  sm: 'xs',
  md: 'md',
  lg: 'lg',
};

export const PlayerAvatar = ({
  avatarUrl,
  username = 'Detective',
  size = 'md',
  bgClassName = 'bg-[#F6EFE0]',
  className = '',
}: PlayerAvatarProps) => {
  const [hasError, setHasError] = useState(false);
  const showImage = Boolean(avatarUrl) && !hasError;

  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full border-[#262320] ${bgClassName} ${SIZE_CLASSES[size]} ${className}`}
    >
      {showImage ? (
        <img
          src={avatarUrl!}
          alt={`${username} avatar`}
          className="h-full w-full object-cover"
          onError={() => setHasError(true)}
        />
      ) : (
        <GameIcon name="fedora" size={ICON_SIZES[size]} />
      )}
    </div>
  );
};
