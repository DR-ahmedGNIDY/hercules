import Link from "next/link";
import { LanguageSwitcher } from "@/components/brand/language-switcher";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/brand/theme-toggle";

/** Plain page frame for legal pages. No marketing links: these also open inside the Android app. */
export function LegalShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="border-b border-border/70">
        <div className="container flex items-center justify-between py-4">
          <Logo />
          <div className="flex items-center gap-1.5">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 sm:py-14">{children}</main>
      <footer className="flex flex-wrap justify-center gap-x-6 border-t border-border/70 py-6 text-sm text-muted-foreground">
        <Link href="/privacy" className="py-2 hover:text-foreground">Privacy · الخصوصية</Link>
        <Link href="/terms" className="py-2 hover:text-foreground">Terms · الشروط</Link>
        <Link href="/delete-account" className="py-2 hover:text-foreground">Delete account · حذف الحساب</Link>
      </footer>
    </div>
  );
}
