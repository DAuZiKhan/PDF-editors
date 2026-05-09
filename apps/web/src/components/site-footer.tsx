export function SiteFooter() {
  return (
    <footer className="border-t border-border/60 py-10">
      <div className="container-narrow flex flex-col items-center justify-between gap-4 text-sm text-muted-foreground sm:flex-row">
        <p>© {new Date().getFullYear()} PDForge. Files auto-deleted after 2 hours.</p>
        <div className="flex items-center gap-4">
          <a href="/privacy" className="hover:text-foreground">Privacy</a>
          <a href="/terms" className="hover:text-foreground">Terms</a>
          <a href="/security" className="hover:text-foreground">Security</a>
        </div>
      </div>
    </footer>
  );
}
