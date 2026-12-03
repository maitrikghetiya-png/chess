import type { ElementType, HTMLAttributes, ReactNode } from 'react';

export type ContainerSize = 'narrow' | 'default' | 'wide';

export interface ContainerProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  size?: ContainerSize;
  as?: ElementType;
}

const SIZE_CLASSES: Record<ContainerSize, string> = {
  narrow: 'max-w-3xl py-10 sm:py-14',
  default: 'max-w-6xl',
  wide: 'max-w-7xl',
};

export function Container({
  children,
  size = 'default',
  as: Component = 'div',
  className = '',
  ...props
}: ContainerProps) {
  return (
    <Component
      className={`mx-auto w-full px-4 sm:px-6 lg:px-8 ${SIZE_CLASSES[size]} ${className}`.trim()}
      {...props}
    >
      {children}
    </Component>
  );
}
