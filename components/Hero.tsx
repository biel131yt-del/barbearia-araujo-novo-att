"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { usePublicSettings } from "@/lib/public-settings";
import { Star, CalendarCheck, MapPin, Clock, ChevronRight } from "lucide-react";
import { WHATSAPP_LINK } from "@/lib/utils";
import { motion } from "framer-motion";

type AgendaSlot = { date: string; time: string };
type AgendaPreview = {
  today: string;
  today_open: boolean;
  slots: AgendaSlot[];
};

function dayLabel(date: string, today: string) {
  if (date === today) return "Hoje";
  const tomorrow = new Date(today + "T12:00:00");
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (date === tomorrow.toISOString().slice(0, 10)) return "Amanhã";
  return new Date(date + "T12:00:00").toLocaleDateString("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
  });
}

export default function Hero() {
  const settings = usePublicSettings();
  const [agenda, setAgenda] = useState<AgendaPreview | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/availability?next=1", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Agenda indisponível");
        setAgenda(await response.json());
      })
      .catch((error) => {
        if (error.name !== "AbortError")
          setAgenda({ today: "", today_open: false, slots: [] });
      });
    return () => controller.abort();
  }, []);
  return (
    <section className="relative isolate min-h-[680px] overflow-hidden rounded-[2.5rem] border border-white/10 p-6 text-white shadow-2xl md:mt-10 md:grid md:min-h-[560px] md:grid-cols-2 md:gap-10 md:p-10 lg:p-12">
      <Image
        src="/hero-barbearia-felipe.png"
        alt="Barbeiro realizando um corte em uma barbearia"
        fill
        priority
        sizes="(max-width: 768px) 100vw, 1200px"
        className="absolute inset-0 -z-20 object-cover object-[64%_center] md:object-center"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-brand-950/55 via-brand-950/75 to-brand-950/95 md:bg-gradient-to-r md:from-brand-950/95 md:via-brand-950/70 md:to-brand-950/35" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_70%_35%,transparent_0%,rgba(4,18,32,0.18)_45%,rgba(4,18,32,0.6)_100%)]" />

      <div className="relative z-10 flex flex-col items-center gap-4 text-center sm:items-start sm:text-left md:gap-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-brand-950/55 px-4 py-1.5 text-xs font-semibold tracking-wide shadow-lg backdrop-blur-md sm:ms-0"
        >
          <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
          4.9 ★ • +500 cortes realizados
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="mt-2 sm:mt-4"
        >
          <h1 className="font-display text-5xl sm:text-6xl md:text-7xl lg:text-8xl leading-[0.95] tracking-wide text-center sm:text-left text-balance">
            SEU CORTE PRONTO EM{" "}
            <span className="brand-accent font-extrabold">1 CLIQUE.</span>
          </h1>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }}
          className="mt-3 max-w-md text-sm leading-relaxed text-slate-200 drop-shadow-md md:text-base lg:text-lg"
        >
          Escolha o serviço, o dia e a hora. Reserve diretamente pelo
          aplicativo. Sem burocracia, com estilo.
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.1 }}
          className="mt-6 flex w-full max-w-md flex-col gap-3 sm:w-auto sm:max-w-none sm:flex-row"
        >
          <Link href="/agendar" className="group relative flex-1">
            <button className="inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-xl font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 h-16 px-8 text-lg press w-full bg-accent text-white shadow-glow-red hover:shadow-glow-red hover:brightness-110">
              <CalendarCheck className="h-5 w-5" />
              Agendar Agora
            </button>
            <div className="absolute -inset-1 bg-gradient-to-r from-red-500 to-orange-500 rounded-xl opacity-0 group-hover:opacity-20 blur-md transition-opacity duration-300" />
          </Link>

          <Link href="#servicos" className="group relative flex-1">
            <button className="inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-xl font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 h-16 px-8 text-lg press w-full border-2 border-white/20 bg-white/5 text-white hover:bg-white/10 hover:border-white">
              <ChevronRight className="h-5 w-5" />
              Ver serviços
            </button>
          </Link>
        </motion.div>

        <div className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-slate-300 sm:justify-start">
          <div className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5" />
            <span>{settings.endereco}</span>
          </div>
          <div className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" />
            <span>Horários flexíveis</span>
          </div>
        </div>
      </div>

      <div className="relative z-10 mt-8 flex flex-col items-center justify-center gap-4 md:mt-0">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.6 }}
          className="w-full max-w-sm rounded-3xl border border-white/15 bg-brand-950/45 p-5 text-white backdrop-blur-xl shadow-card"
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${agenda?.today_open ? "bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,.8)]" : "bg-amber-400"}`}
                />
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-slate-300">
                  {agenda?.today_open ? "Agenda aberta hoje" : "Próximos horários"}
                </p>
              </div>
              <p className="mt-1 text-sm text-slate-400">
                Escolha um horário e finalize sua reserva.
              </p>
            </div>
            <CalendarCheck className="h-5 w-5 text-red-300" />
          </div>

          {!agenda ? (
            <div className="grid grid-cols-2 gap-2">
              {[1, 2, 3, 4].map((item) => (
                <div key={item} className="h-14 animate-pulse rounded-xl bg-white/10" />
              ))}
            </div>
          ) : agenda.slots.length ? (
            <div className="grid grid-cols-2 gap-2">
              {agenda.slots.map((slot) => (
                <Link
                  key={slot.date + slot.time}
                  href="/agendar"
                  className="group rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 transition hover:border-red-400/60 hover:bg-red-500/10"
                >
                  <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    {dayLabel(slot.date, agenda.today)}
                  </span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-base font-bold text-white">
                    <Clock className="h-3.5 w-3.5 text-red-300" />
                    {slot.time}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
              Novos horários serão liberados em breve.
            </div>
          )}
        </motion.div>

        <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-white/5 p-5 text-white backdrop-blur-md shadow-card">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-400 mb-1">
            Sua próxima visita
          </p>
          <p className="text-sm text-slate-300 font-medium">
            Escolha um serviço e consulte todos os dias disponíveis.
          </p>
          <Link href="/agendar" className="block mt-4">
            <button className="inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all active:scale-[0.98] h-11 px-4 text-sm w-full bg-accent text-white shadow-glow-red-sm hover:shadow-glow-red">
              Reservar <ChevronRight className="h-4 w-4" />
            </button>
          </Link>
        </div>
      </div>
    </section>
  );
}
