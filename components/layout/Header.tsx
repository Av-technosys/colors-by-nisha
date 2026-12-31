"use client";

import { Icon } from "@/components/ui/Icon";
import { images } from "@/data/home";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useStore } from "@/components/store/StoreContext";
import { Container } from "./Container";

const noopSubscribe = () => () => {};

export interface HeaderProps {
  savedCount?: number;
  cartCount?: number;
  onShop?: () => void;
  onPanel?: (name: string) => void;
  solid?: boolean;
  activeNav?: "home" | "shop" | "about" | "contact" | "blogs";
}

export function Header({
  savedCount,
  cartCount,
  onPanel,
  solid = false,
  activeNav,
}: HeaderProps = {}) {
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const isHome = pathname === "/";
  const { cart, wishlist, menuOpen, setMenuOpen, setCartOpen, setSearchOpen } = useStore();
  const isMounted = useSyncExternalStore(noopSubscribe, () => true, () => false);

  useEffect(() => {
    if (solid) return;
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [solid]);

  const liveCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const liveWishlistCount = wishlist.length;

  // Auto-updating cart & wishlist counts from global StoreContext
  const displayCartCount = isMounted ? liveCartCount : (cartCount ?? 0);
  const displayWishlistCount = isMounted ? liveWishlistCount : (savedCount ?? 0);

  const isEffectiveSolid = solid || !isHome || scrolled;

  const handleMenuClick = () => {
    setMenuOpen(true);
    if (onPanel) onPanel("Menu");
  };

  const handlePanelClick = (name: string, panelName?: string) => {
    if (name === "Search") {
      setSearchOpen(true);
      return;
    }
    if (name === "Cart" || panelName === "Shopping bag") {
      setCartOpen(true);
      return;
    }
    onPanel?.(panelName || name);
  };

  const currentNav =
    activeNav ||
    (pathname === "/"
      ? "home"
      : pathname.startsWith("/shop")
      ? "shop"
      : pathname.startsWith("/about")
      ? "about"
      : pathname.startsWith("/contact")
      ? "contact"
      : pathname.startsWith("/blog")
      ? "blogs"
      : undefined);

  const headerClass =
    !isHome || solid
      ? "sticky top-0 z-30 h-[68px] md:h-[88px] lg:h-[100px] w-full bg-white text-ink shadow-xs border-b border-neutral-100"
      : `sticky top-0 z-30 h-[68px] md:h-[88px] lg:h-[100px] w-full bg-white text-ink transition-[background-color,color,box-shadow] duration-500 ease-out motion-reduce:transition-none lg:fixed ${
          scrolled
            ? "lg:bg-white lg:text-ink lg:shadow-sm"
            : "lg:bg-white/0 lg:text-white lg:shadow-none"
        }`;

  return (
    <>
      <header className={headerClass}>
        <Container className="grid h-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:gap-5">
          <button
            className="col-start-1 row-start-1 justify-self-start p-2 lg:hidden text-ink cursor-pointer"
            aria-label="Open menu"
            aria-controls="mobile-menu"
            aria-expanded={menuOpen}
            onClick={handleMenuClick}
          >
            <Icon name="menu" size={22} />
          </button>
          <Link
            href="/"
            className="relative col-start-2 block h-[60px] md:h-[80px] lg:h-[90px] w-[56px] md:w-[72px] lg:col-start-auto"
            aria-label="Colors by Nisha home"
            onClick={() => {
              if (pathname === "/") {
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
          >
            <Image
              src={images[2]}
              unoptimized
              alt="Colors by Nisha Vijay"
              fill
              sizes="100px"
              priority
              className={`object-contain transition-opacity duration-500 ease-out motion-reduce:transition-none ${
                isEffectiveSolid ? "opacity-0" : "opacity-0 lg:opacity-100"
              }`}
            />
            <Image
              src={images[1]}
              unoptimized
              alt=""
              fill
              sizes="100px"
              priority
              className={`object-contain transition-opacity duration-500 ease-out motion-reduce:transition-none ${
                isEffectiveSolid ? "opacity-100" : "opacity-100 lg:opacity-0"
              }`}
            />
          </Link>
          <nav
            className="hidden min-w-0 items-center justify-center gap-4 font-display text-sm tracking-wide lg:flex xl:gap-8 xl:text-[15px]"
            aria-label="Main navigation"
          >
            <Link
              className={`py-3 hover:underline underline-offset-8 transition-colors ${
                currentNav === "home" ? "font-semibold underline" : ""
              }`}
              href="/"
              onClick={() => {
                if (pathname === "/") {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
            >
              Home
            </Link>
            <Link
              className={`py-3 hover:underline underline-offset-8 transition-colors ${
                currentNav === "shop" ? "font-semibold underline" : ""
              }`}
              href="/shop"
            >
              Shop
            </Link>
            <Link
              className={`py-3 hover:underline underline-offset-8 transition-colors ${
                currentNav === "about" ? "font-semibold underline" : ""
              }`}
              href="/about"
            >
              About us
            </Link>
            <Link
              className={`py-3 hover:underline underline-offset-8 transition-colors ${
                currentNav === "contact" ? "font-semibold underline" : ""
              }`}
              href="/contact"
            >
              Contact
            </Link>
            <Link
              className={`py-3 hover:underline underline-offset-8 transition-colors ${
                currentNav === "blogs" ? "font-semibold underline" : ""
              }`}
              href="/blog"
            >
              Blogs
            </Link>
          </nav>
          <div className="col-start-3 row-start-1 flex items-center justify-end gap-1 md:gap-2 lg:gap-4">
            {[
              { name: "Search", icon: "search", mobile: true },
              { name: "Account", icon: "user", mobile: false, href: "/dashboard" },
              {
                name: "Wishlist",
                icon: "heart",
                mobile: false,
                href: "/wishlist",
                count: displayWishlistCount,
              },
              {
                name: "Cart",
                panel: "Shopping bag",
                icon: "cart",
                mobile: false,
                count: displayCartCount,
              },
            ].map((item) =>
              item.href ? (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`relative min-h-11 min-w-8 items-center justify-center cursor-pointer ${
                    item.mobile ? "inline-flex" : "hidden md:inline-flex"
                  }`}
                  aria-label={item.name}
                >
                  <Icon name={item.icon} size={21} />
                  {typeof item.count === "number" && item.count > 0 && (
                    <span className="absolute -right-1 -top-px size-4 rounded-md bg-[#d0473e] text-center font-display text-[10px] leading-4 text-white font-medium">
                      {item.count}
                    </span>
                  )}
                </Link>
              ) : (
                <button
                  key={item.name}
                  className={`relative min-h-11 min-w-8 items-center justify-center cursor-pointer ${
                    item.mobile ? "inline-flex" : "hidden md:inline-flex"
                  }`}
                  aria-label={item.name}
                  onClick={() => handlePanelClick(item.name, item.panel)}
                >
                  <Icon name={item.icon} size={21} />
                  {item.name === "Cart" && displayCartCount > 0 && (
                    <span className="absolute -right-1 -top-px size-4 rounded-md bg-[#d0473e] text-center font-display text-[10px] leading-4 text-white font-medium">
                      {displayCartCount}
                    </span>
                  )}
                  {item.name === "Wishlist" && displayWishlistCount > 0 && (
                    <span className="absolute -right-1 -top-px size-4 rounded-md bg-[#d0473e] text-center font-display text-[10px] leading-4 text-white font-medium">
                      {displayWishlistCount}
                    </span>
                  )}
                </button>
              )
            )}
          </div>
        </Container>
      </header>
      {scrolled && !pathname.startsWith("/products/") && (
        <button
          className="fixed bottom-[calc(85px+env(safe-area-inset-bottom))] right-4 z-20 size-10 rounded-full bg-white text-xl shadow-md transition-transform hover:-translate-y-1 md:bottom-8 md:right-8 md:size-12 md:text-2xl cursor-pointer"
          aria-label="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        >
          ↑
        </button>
      )}
    </>
  );
}
