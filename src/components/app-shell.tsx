"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { formatWeekdayDate, todayIsoDate } from "@/lib/format";
import {
  BrandMark,
  IconCalendar,
  IconCard,
  IconClose,
  IconDashboard,
  IconDog,
  IconMenu,
  IconPackage,
  IconSliders,
  IconStethoscope,
  IconUsers,
  type IconProps,
} from "./icons";

type NavItem = {
  href: string;
  label: string;
  short: string;
  icon: (props: IconProps) => ReactNode;
};

const GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Rotina",
    items: [
      { href: "/", label: "Visão geral", short: "Painel", icon: IconDashboard },
      { href: "/agenda", label: "Agenda", short: "Agenda", icon: IconCalendar },
      { href: "/atendimentos", label: "Atendimentos", short: "Atender", icon: IconStethoscope },
    ],
  },
  {
    label: "Base",
    items: [
      { href: "/tutores", label: "Tutores", short: "Tutores", icon: IconUsers },
      { href: "/animais", label: "Animais", short: "Animais", icon: IconDog },
      { href: "/estoque", label: "Estoque", short: "Estoque", icon: IconPackage },
      { href: "/pagamentos", label: "Pagamentos", short: "Pagar", icon: IconCard },
    ],
  },
  {
    label: "Sistema",
    items: [{ href: "/cadastros", label: "Cadastros", short: "Cadastros", icon: IconSliders }],
  },
];

const ALL_ITEMS = GROUPS.flatMap((group) => group.items);
const BOTTOM_ITEMS = ALL_ITEMS.filter((item) =>
  ["/", "/agenda", "/atendimentos", "/estoque"].includes(item.href),
);

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [today, setToday] = useState("");

  const current = ALL_ITEMS.filter((item) => isActive(pathname, item.href)).sort(
    (a, b) => b.href.length - a.href.length,
  )[0];

  useEffect(() => {
    setToday(formatWeekdayDate(todayIsoDate()));
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <div className="shell">
      <aside className={`sidebar${open ? " open" : ""}`} aria-label="Navegação principal">
        <div className="brand">
          <Link className="brand-link" href="/" onClick={() => setOpen(false)}>
            <span className="brand-mark">
              <BrandMark size={20} />
            </span>
            <span>
              <span className="brand-name">
                vetia<span>.</span>
              </span>
              <span className="brand-sub">Clínica Veterinária</span>
            </span>
          </Link>
          <button
            type="button"
            className="btn btn-icon sidebar-close only-mobile"
            aria-label="Fechar menu"
            onClick={() => setOpen(false)}
          >
            <IconClose size={18} />
          </button>
        </div>

        <nav className="nav">
          {GROUPS.map((group) => (
            <div className="nav-section" key={group.label}>
              <span className="nav-label">{group.label}</span>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`nav-link${active ? " active" : ""}`}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setOpen(false)}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-foot">
          <strong>Ambiente de demonstração</strong>
          TDE · Programação em Banco de Dados
          <div className="mono" style={{ marginTop: 4 }}>
            Next.js 16 · MySQL 8.4
          </div>
        </div>
      </aside>

      {open ? (
        <div className="sidebar-scrim" aria-hidden="true" onClick={() => setOpen(false)} />
      ) : null}

      <div className="main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn btn-icon only-mobile"
              aria-label="Abrir menu"
              aria-expanded={open}
              onClick={() => setOpen(true)}
            >
              <IconMenu size={19} />
            </button>
            <span className="topbar-title">{current?.label ?? "Visão geral"}</span>
          </div>
          <div className="topbar-right">
            <span className="topbar-date">{today}</span>
            <span className="demo-pill">Demonstração</span>
            <span className="avatar" title="Recepção">
              RC
            </span>
          </div>
        </header>

        <main className="page">{children}</main>
      </div>

      <nav className="bottom-nav" aria-label="Atalhos">
        {BOTTOM_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`bottom-link${active ? " active" : ""}`}
              aria-current={active ? "page" : undefined}
            >
              <Icon size={19} />
              <span>{item.short}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
