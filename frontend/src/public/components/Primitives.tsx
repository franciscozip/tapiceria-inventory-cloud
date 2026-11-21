import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export function Heading({
  as = "h2",
  children,
  className = "",
}: {
  as?: "h1" | "h2" | "h3";
  children: ReactNode;
  className?: string;
}) {
  const Tag = as;
  return <Tag className={className}>{children}</Tag>;
}

export function ArrowIcon({ back = false }: { back?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20">
      {back ? <path d="M16 10H5m4 5-5-5 5-5" /> : <path d="M4 10h11M11 5l5 5-5 5" />}
    </svg>
  );
}

export function WhatsAppIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path d="M20.5 11.7a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.4-4.7A8.5 8.5 0 1 1 20.5 11.7Z" />
      <path d="M8.3 7.9c.2-.4.4-.4.7-.4h.4c.2 0 .3.1.4.4l.8 1.8c.1.3.1.5-.1.7l-.6.7c-.2.2-.1.4 0 .6.6 1.1 1.5 2 2.6 2.6.2.1.4.1.6-.1l.8-1c.2-.2.4-.3.7-.2l1.8.9c.3.1.4.3.4.5 0 .4-.2 1.4-1 1.9-.6.4-1.4.7-2.5.3-1.4-.4-3.2-1.3-4.7-2.8-1.3-1.3-2.2-2.9-2.4-4.1-.3-1 .1-1.7.5-2.2" />
    </svg>
  );
}

export function ButtonLink({
  children,
  to,
  variant = "primary",
  className = "",
  title,
}: {
  children: ReactNode;
  to: string;
  variant?: "primary" | "secondary" | "light" | "text";
  className?: string;
  title?: string;
}) {
  return (
    <Link className={`button button--${variant} ${className}`} title={title} to={to}>
      <span>{children}</span>
      {variant !== "text" && <ArrowIcon />}
    </Link>
  );
}

export function WhatsAppLink({
  children,
  className,
  message,
  label,
}: {
  children: ReactNode;
  className: string;
  message?: string;
  label?: string;
}) {
  const href = `https://wa.me/?text=${encodeURIComponent(
    message ?? "Hola, quiero conversar con Cuero Vivo.",
  )}`;

  return (
    <a aria-label={label} className={className} href={href} rel="noreferrer" target="_blank">
      {children}
    </a>
  );
}
