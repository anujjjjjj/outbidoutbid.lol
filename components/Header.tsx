import Link from "next/link";

const links = [
  { href: "/", label: "Board" },
  { href: "/stats", label: "Stats" },
  { href: "/hall-of-fame", label: "Hall of fame" },
  { href: "/rules", label: "Rules" },
];

export default function Header() {
  return (
    <header className="bg-background">
      <div className="max-w-3xl mx-auto px-4 py-6 flex items-center justify-between gap-4">
        <Link href="/" className="text-xl font-medium tracking-tight text-foreground">
          outbid<span className="text-accent">outbid.lol</span>
        </Link>
        <nav className="flex items-center gap-5 text-sm font-medium text-muted">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-accent transition-colors">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
