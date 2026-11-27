"use client";
import Image from "next/image";
import { findMenuItem } from "@/lib/cart";
import type { MenuCategoryId } from "@/lib/menu";
import { useCart } from "./CartProvider";

const GLYPHS: Record<MenuCategoryId, React.ReactNode> = {
  pizzas: (
    <>
      <path d="M4 7c5-3 11-3 16 0l-8 14Z" />
      <circle cx="10" cy="10.5" r="1" />
      <circle cx="14" cy="11" r="1" />
      <circle cx="12" cy="15" r="1" />
    </>
  ),
  starters: (
    <>
      <path d="M4 12h16a8 8 0 0 1-16 0Z" />
      <path d="M8 9c0-2 2-2 2-4m4 4c0-2 2-2 2-4" />
    </>
  ),
  desserts: (
    <>
      <path d="M4 20h16M6 20l-1-8h14l-1 8" />
      <path d="M5 12c0-3 3-5 7-5s7 2 7 5" />
      <circle cx="12" cy="5" r="1.2" />
    </>
  ),
  drinks: (
    <>
      <path d="M6 4h12l-1.5 16h-9Z" />
      <path d="M7.5 10h9M14 4l2-2" />
    </>
  ),
};

/** The dish photo when there is one, otherwise a quiet category icon, so the cart never shows a broken image. */
export function ItemThumb({ id, size = 64, category }: { id: string; size?: number; category?: MenuCategoryId }) {
  const { images } = useCart();
  const src = category ? undefined : images[id];
  if (src) return <Image src={src} alt="" width={size} height={size} className="item-thumb" sizes={`${size}px`} />;
  const kind = category ?? findMenuItem(id)?.category ?? "pizzas";
  return (
    <span className="item-thumb item-glyph" style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 24 24" width={size * 0.5} height={size * 0.5} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        {GLYPHS[kind]}
      </svg>
    </span>
  );
}
