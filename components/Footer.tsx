import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-border mt-16">
      <div className="max-w-3xl mx-auto px-4 py-8 flex flex-col gap-3 text-sm text-muted">
        <p>Built as a joke. Charged in real money. Both parts are true.</p>
        <nav className="flex flex-wrap gap-x-4 gap-y-1">
          <Link href="/stats" className="underline hover:text-accent">
            Live stats
          </Link>
          <Link href="/hall-of-fame" className="underline hover:text-accent">
            Hall of fame
          </Link>
          <Link href="/rules" className="underline hover:text-accent">
            Rules
          </Link>
        </nav>
        <p>
          Not affiliated with{" "}
          <a
            href="https://outbid.lol"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-accent"
          >
            outbid.lol
          </a>
          . Enormous fans of it, and of{" "}
          <a
            href="https://x.com/jonathan_wilke"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-accent"
          >
            @jonathan_wilke
          </a>
          .
        </p>
      </div>
    </footer>
  );
}
