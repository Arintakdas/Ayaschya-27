import React from 'react';
import Link from 'next/link';

type ButtonVariant = 'primary' | 'secondary' | 'quiet';

interface ButtonProps {
  href?: string;
  children: React.ReactNode;
  variant?: ButtonVariant;
  className?: string;
  type?: 'button' | 'submit' | 'reset';
  onClick?: () => void;
  disabled?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#22F08C] text-[#050A08] font-bold shadow-[0_0_24px_rgba(34,240,140,0.32)] hover:shadow-[0_0_32px_rgba(34,240,140,0.5)] hover:bg-[#38f59a]',
  secondary:
    'border border-[rgba(34,240,140,0.35)] bg-[#050A08]/60 text-[#F2F7F4] hover:border-[#22F08C] hover:text-[#22F08C]',
  quiet:
    'border border-[rgba(34,240,140,0.28)] bg-transparent text-[#22F08C] hover:bg-[#22F08C] hover:text-[#050A08]',
};

export function Button({
  href,
  children,
  variant = 'primary',
  className = '',
  type = 'button',
  onClick,
  disabled,
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3 font-mono text-xs uppercase tracking-[0.14em] transition-all duration-200 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#22F08C] focus-visible:outline-offset-2';

  const classes = `${base} ${VARIANT_CLASSES[variant]} ${className}`;

  if (href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button type={type} onClick={onClick} disabled={disabled} className={classes}>
      {children}
    </button>
  );
}
