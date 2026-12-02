"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Menu, X } from "lucide-react";
import { usePublicSettings, contactLink } from "@/lib/public-settings";
export default function Header() {
  const settings = usePublicSettings();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-brand-950/95 backdrop-blur">
      <div className="container-mobile h-[76px] flex items-center justify-between gap-4 md:h-20">
        <Link href="/" className="flex items-center gap-3">
          <Image
            src="/logo-felipe-araujo.png"
            alt="Logo Barbearia Felipe Araújo"
            width={44}
            height={62}
            priority
            className="h-[58px] w-auto rounded-md border border-white/15 object-contain shadow-sm"
          />
          <span className="font-display text-lg tracking-wide text-white sm:text-xl">
            {settings.nome_barbearia.toUpperCase()}
          </span>
        </Link>
        <nav
          aria-label="Navegação principal"
          className="hidden md:flex gap-6 items-center text-sm text-slate-300"
        >
          <Link href="/#servicos">Serviços</Link>
          <Link href="/cliente">Minha conta</Link>
          <Link
            href="/agendar"
            className="rounded-xl bg-accent px-4 py-2 text-white font-semibold"
          >
            Agendar
          </Link>
        </nav>
        <button
          aria-label={open ? "Fechar menu" : "Abrir menu"}
          aria-expanded={open}
          aria-controls="mobile-menu"
          className="md:hidden p-2 text-white"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <nav
          id="mobile-menu"
          aria-label="Menu do celular"
          className="md:hidden border-t border-white/10 p-4 space-y-2 bg-brand-950"
        >
          {[
            ["Agendar horário", "/agendar"],
            ["Minha conta", "/cliente"],
            ["Serviços", "/#servicos"],
          ].map(([label, href]) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className="block rounded-xl px-4 py-3 text-white hover:bg-white/10"
            >
              {label}
            </Link>
          ))}
          <a
            href={contactLink(
              settings.telefone_whatsapp,
              "Olá! Tenho uma dúvida sobre o atendimento.",
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-xl px-4 py-3 text-green-400"
          >
            Falar no WhatsApp
          </a>
        </nav>
      )}
    </header>
  );
}
