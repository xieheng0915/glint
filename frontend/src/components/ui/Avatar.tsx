import { User } from 'lucide-react';
import { cn } from '@/lib/utils';

type AvatarProps = {
  src?: string | null;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
};

const sizeClass = {
  sm: 'h-8 w-8',
  md: 'h-11 w-11',
  lg: 'h-20 w-20',
};

function normalizeAvatarSrc(src: string | null | undefined) {
  if (!src) return null;

  try {
    const parsed = new URL(src);
    if (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === 'backend'
    ) {
      return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  } catch {
    // Relative avatar URLs can be rendered directly.
  }

  return src;
}

export function Avatar({ src, alt, size = 'md', className }: AvatarProps) {
  const normalizedSrc = normalizeAvatarSrc(src);

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#eee7f8] text-[#7d5cc6] ring-1 ring-[#d9cdec]',
        sizeClass[size],
        className,
      )}
    >
      {normalizedSrc ? (
        <img src={normalizedSrc} alt={alt} className="h-full w-full object-cover" />
      ) : (
        <User className={size === 'lg' ? 'h-8 w-8' : 'h-4 w-4'} aria-hidden="true" />
      )}
    </span>
  );
}
