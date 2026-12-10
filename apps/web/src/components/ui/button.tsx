import type { ButtonHTMLAttributes } from 'react';
import { Link, type LinkProps } from 'react-router';
import { cn } from '../../lib/cn';
import { buttonClasses, type StyleProps } from './button-classes';

export function Button({
  variant,
  size,
  block,
  className,
  type = 'button',
  ...props
}: StyleProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={cn(buttonClasses({ variant, size, block }), className)}
      {...props}
    />
  );
}

export function ButtonLink({ variant, size, block, className, ...props }: StyleProps & LinkProps) {
  return <Link className={cn(buttonClasses({ variant, size, block }), className)} {...props} />;
}
