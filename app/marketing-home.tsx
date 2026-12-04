import Link from "next/link";

const features = [
  { icon: "▤", title: "GST & non-GST invoices", detail: "Create a printable invoice preview with a subtotal, GST calculation, and your business details." },
  { icon: "↗", title: "Printable invoice pages", detail: "Open and print a client-friendly invoice page. Demo invoice links use data saved in this browser." },
  { icon: "◷", title: "Payment follow-ups", detail: "Review pending invoices and open a pre-filled WhatsApp draft. Messages are never sent automatically." },
  { icon: "⌕", title: "Your clients, organised", detail: "Keep client details and invoice history together instead of hunting through old messages." },
  { icon: "◴", title: "A clearer cash-flow picture", detail: "See paid, pending, and overdue totals at a glance before month-end comes around." },
  { icon: "⌂", title: "Your business details", detail: "Add your business name, GST details, address, and invoice defaults to the printable preview." },
];

function VideoPlaceholder({ landing = false }: { landing?: boolean }) {
  return (
    <section className={`video-placeholder ${landing ? "landing-video" : ""}`} aria-label="YouTube video placeholder">
      <div>
        <span className="play-circle" aria-hidden="true">▶</span>
        <strong>YouTube video goes here</strong>
        <p>Drop your video embed here when you&apos;re ready.<br />We&apos;ve kept this spot open for your walkthrough.</p>
      </div>
    </section>
  );
}

export default function MarketingHome() {
  return (
    <>
      <header className="marketing-header site-header">
        <div className="container" style={{ display: "flex", alignItems: "center", width: "min(1180px,calc(100% - 48px))" }}>
          <Link className="brand" href="/" aria-label="Cabillora home"><img src="/logo-mark.png" alt=""/><span>cabillora<span>.</span></span></Link>
          <nav className="marketing-nav" style={{ marginLeft: "auto" }}>
            <a href="#features">Features</a><a href="#how-it-works">How it works</a><a href="#pricing">Pricing</a>
          </nav>
          <div className="header-actions"><Link className="button ghost" href="/login">Log in</Link><Link className="button primary" href="/signup">Get started <span aria-hidden="true">↗</span></Link></div>
        </div>
      </header>
      <main>
        <section className="hero">
          <div className="container hero-grid">
            <div className="hero-copy">
              <div className="eyebrow">The easier way to run your business</div>
              <h1>Invoice today.<br /><em>Get paid sooner.</em></h1>
              <p>A simple invoicing demo for India&apos;s small businesses. Create GST or non-GST invoices, manage sample clients, and review what&apos;s still marked unpaid.</p>
              <div className="hero-actions"><Link className="button primary" href="/signup">Try your first invoice <span aria-hidden="true">→</span></Link><a className="button" href="#how-it-works"><span aria-hidden="true">▷</span> See how it works</a></div>
              <div className="trust-row"><span className="trust-stars">★★★★★</span><span>Made for freelancers &amp; growing businesses</span></div>
            </div>
            <div className="hero-art" aria-label="Invoice preview illustration">
              <div className="hero-glow" />
              <div className="hero-sheet"><div className="mock-top"><div className="mock-logo">your business<span style={{ color: "#17231d" }}>.</span></div><div className="mock-label">INVOICE<small>INV-2025-048</small></div></div><div className="mock-bill"><div>BILL TO<strong>Aditi Sharma</strong>aditi@example.com</div><div style={{ textAlign: "right" }}>DATE<strong>16 Jun 2025</strong>DUE IN 7 DAYS</div></div><div className="mock-lines"><div className="mock-line" /><div className="mock-line" /><div className="mock-line" /></div><div className="mock-total"><span>Total incl. GST</span><strong>₹29,264</strong></div></div>
              <div className="float-chip">Payments collected<strong>↑ 18% this month</strong></div>
            </div>
          </div>
        </section>
        <div className="proof-strip"><div className="container">A browser-based preview for <strong>freelancers</strong> · <strong>studios</strong> · <strong>consultants</strong> · <strong>independent businesses</strong></div></div>
        <section className="features-section" id="features"><div className="container"><div className="section-heading"><div className="eyebrow">Less chasing. More doing.</div><h2>Everything you need to get paid.</h2><p>Spend less time tidying spreadsheets and more time on the work your clients love.</p></div><div className="features-grid">{features.map((feature) => <article className="feature-card card" key={feature.title}><span className="feature-icon" aria-hidden="true">{feature.icon}</span><h3>{feature.title}</h3><p>{feature.detail}</p></article>)}</div></div></section>
        <section id="how-it-works" style={{ padding: "0 0 78px" }}><div className="container"><div className="section-heading"><div className="eyebrow">A little walkthrough</div><h2>From invoice to payment, simply.</h2><p>See how to create a sample invoice, print its preview, and review pending payments.</p></div><VideoPlaceholder landing /></div></section>
        <section className="pricing-section" id="pricing"><div className="container"><div className="section-heading"><div className="eyebrow">Pricing that feels fair</div><h2>Start free. Grow when you&apos;re ready.</h2><p>Plenty of room to try things out before you need more.</p></div><div className="price-grid"><article className="price-card card"><h3>Free</h3><div className="price">₹0 <small>/ month</small></div><div className="price-caption">A comfortable place to start.</div><ul><li>✓ Up to 10 invoices / month</li><li>✓ GST and non-GST invoices</li><li>✓ Client &amp; payment dashboard</li><li>✓ Shareable invoice pages</li></ul><Link href="/signup" className="button" style={{ width: "100%" }}>Get started free</Link></article><article className="price-card featured card"><span className="eyebrow">Made for growing businesses</span><h3 style={{ marginTop: 10 }}>Pro</h3><div className="price">₹499 <small>/ month</small></div><div className="price-caption">More room, fewer follow-ups.</div><ul><li>✓ Unlimited invoices</li><li>✓ Payment reminders</li><li>✓ Your own logo on invoices</li><li>✓ Secure Razorpay checkout</li></ul><Link href="/signup" className="button primary" style={{ width: "100%" }}>Start with Pro</Link></article></div><p style={{ marginTop: 17, color: "var(--muted)", fontSize: 10 }}>Pro is a 30-day pass billed securely through Razorpay (UPI, cards, netbanking).</p></div></section>
        <section className="marketing-cta"><div className="container"><div className="eyebrow">Your next invoice is a good place to start</div><h2>Make getting paid feel easier.</h2><p>Set up your workspace and see what your invoice flow could look like.</p><Link href="/signup" className="button primary">Create your free account <span aria-hidden="true">→</span></Link></div></section>
      </main>
      <footer className="site-footer"><div className="container footer-inner"><Link className="brand" style={{ fontSize: 17 }} href="/"><span>cabillora<span>.</span></span></Link><span>For the people building something of their own. © 2025 Cabillora</span></div></footer>
    </>
  );
}
