import { useState } from 'react';
import { User } from 'lucide-react';

export type PlayerAvatarSize = 'sm' | 'md' | 'lg' | 'xl';

export interface PlayerAvatarProps {
  name?: string;
  photoUrl?: string | null;
  isRegistered?: boolean;
  size?: PlayerAvatarSize;
  className?: string;
}

const SIZE_CLASSES: Record<PlayerAvatarSize, string> = {
  sm: 'h-12 w-12 text-xs rounded-lg',
  md: 'h-16 w-16 text-sm rounded-xl',
  lg: 'h-24 w-24 text-lg rounded-xl',
  xl: 'h-32 w-32 sm:h-36 sm:w-36 text-2xl rounded-2xl',
};

function getInitials(name: string): string {
  const clean = name.replace(/\(demo\)/i, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Q';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function PlayerAvatar({
  name = '',
  photoUrl = null,
  isRegistered = true,
  size = 'md',
  className = '',
}: PlayerAvatarProps) {
  const [imageFailed, setImageFailed] = useState(false);

  if (!isRegistered) {
    return (
      <div
        aria-hidden="true"
        className={`inline-flex items-center justify-center border border-dashed border-border-strong bg-surface-muted/70 text-ink-subtle shrink-0 ${SIZE_CLASSES[size]} ${className}`.trim()}
      >
        <User className="h-1/2 w-1/2 stroke-[1.5]" />
      </div>
    );
  }

  const showImage = Boolean(photoUrl) && !imageFailed;

  if (showImage && photoUrl) {
    return (
      <div
        className={`relative overflow-hidden border border-border-hairline bg-surface-muted shrink-0 ${SIZE_CLASSES[size]} ${className}`.trim()}
      >
        <img
          src={photoUrl}
          alt={name ? `${name} portrait` : 'Player portrait'}
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
          className="h-full w-full object-cover object-top"
        />
      </div>
    );
  }

  return (
    <div
      aria-label={name ? `${name} monogram` : 'Player monogram'}
      className={`inline-flex items-center justify-center border border-[#D7A642]/35 bg-[#14243A] font-display font-bold tracking-tight text-[#D7A642] shrink-0 ${SIZE_CLASSES[size]} ${className}`.trim()}
    >
      {getInitials(name)}
    </div>
  );
}
