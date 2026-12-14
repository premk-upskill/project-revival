import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-[#0d2638] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-cyan-200/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full border border-white/10" />
        <div className="relative [&_span]:text-white [&_span_span]:text-cyan-100">
          <Logo />
        </div>
        <div className="relative space-y-6">
          <h2 className="text-4xl font-extrabold leading-tight">
            Teach Python on Monday.
            <br />
            Learn Figma on Friday.
          </h2>
          <p className="max-w-sm text-white/70">
            Every member starts with 5 TO Credits. Teach a session to earn more, spend them to learn
            anything.
          </p>
        </div>
        <p className="relative text-sm text-white/50">
          Exchange what you know. Learn what you need.
        </p>
      </aside>
      <main className="flex flex-col px-4 py-8 sm:px-10">
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="text-3xl font-extrabold text-foreground">{title}</h1>
          <p className="mt-2 text-muted-foreground">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div>
        </div>
      </main>
    </div>
  );
}
