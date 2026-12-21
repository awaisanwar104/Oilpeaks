// Landing page markup, imported from the provided OilPeaks design.
// Styled by the Tailwind Play CDN + token config loaded in layout.tsx.
/* eslint-disable */
export const landingHtml = `

  <!-- Top Navigation -->
  <header class="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant">
    <div class="max-w-[1200px] mx-auto px-gutter-lg h-16 flex items-center justify-between gap-gutter-lg">
      <a href="#top" class="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded">
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <rect width="28" height="28" rx="4" fill="#0037B0"></rect>
          <path d="M6 20L12.5 9L16.5 15.5L19.5 11.5L22 20H6Z" fill="#FFFFFF"></path>
          <circle cx="19.5" cy="7.5" r="2.5" fill="#FD651E"></circle>
        </svg>
        <span class="font-headline text-headline-sm text-light-on-surface tracking-tight" data-design-text-token="headline-sm">OilPeaks</span>
      </a>

      <nav aria-label="Primary" class="hidden md:flex items-center gap-gutter-xl">
        <a href="#features" class="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change">
          <span data-design-text-token="label-lg">Features</span>
        </a>
        <a href="#workflows" class="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change">
          <span data-design-text-token="label-lg">Bay Workflow</span>
        </a>
        <a href="#pricing" class="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change">
          <span data-design-text-token="label-lg">Pricing</span>
        </a>
      </nav>

      <div class="flex items-center gap-gutter-sm">
        <a href="/login" data-component-id="button-secondary" data-component-type="button" data-component-variant="secondary" class="hidden sm:inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-state-change">
          <span data-design-text-token="label-lg">Log in</span>
        </a>
        <a href="/signup" data-component-id="button-primary" data-component-type="button" data-component-variant="primary" class="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change">
          <span data-design-text-token="label-lg">Sign up</span>
        </a>
      </div>
    </div>
  </header>

  <main id="top" class="flex-1">

    <!-- Editorial Centered Hero -->
    <section class="py-16 lg:py-20 border-b border-light-outline-variant bg-light-surface">
      <div class="max-w-[1200px] mx-auto px-gutter-lg">
        <div class="max-w-3xl mx-auto text-center flex flex-col items-center gap-gutter-lg">
          <span data-component-id="badge-success" data-component-type="badge" data-component-variant="success" role="status" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container text-light-on-surface font-label text-label-sm border border-light-outline-variant">
            <span class="w-2 h-2 rounded-full bg-success" aria-hidden="true"></span>
            <span data-design-text-token="label-sm">Built for Oil Change, Lube &amp; Tyre Shops</span>
          </span>

          <h1 class="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance" data-design-text-token="display-lg">
            Run every oil bay, plate, and rupee in 30 seconds.
          </h1>

          <p class="font-body text-body-lg text-light-on-surface-variant max-w-2xl text-pretty" data-design-text-token="body-lg">
            OilPeaks replaces paper registers and slow retail POS screens. Look up a vehicle by plate number, bill the oil change in seconds, send the PDF invoice on WhatsApp, and track Shell, ZIC, and Total stock in real time.
          </p>

          <div class="flex flex-wrap items-center justify-center gap-gutter-md pt-2">
            <a href="#demo" data-component-id="button-with-icon" data-component-type="button" data-component-variant="with-icon" class="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change">
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">play_arrow</span>
              <span data-design-text-token="label-lg">Book 15-Min Live Demo</span>
            </a>
            <a href="/dashboard" data-component-id="button-secondary" data-component-type="button" data-component-variant="secondary" class="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-state-change">
              <span data-design-text-token="label-lg">Preview Shop Dashboard</span>
            </a>
          </div>
        </div>

        <!-- Hero Visual Frame -->
        <div class="mt-12 rounded border border-light-outline-variant bg-light-surface-container-lowest overflow-hidden">
          <div class="relative">
            <img src="https://lh3.googleusercontent.com/aida/ALJJyrC5NoHl4pl1yMQ5EmY7lsg-KRO9b5V5mxDXAev-P1h3lUxoEzY1QdJi5U8s9UKBPqgGrFArKsjH1rHmDr0gm327vnJuKkXltsqvykLk8mH_F6HVanC27Hv1V_nTTM6vOUVkSz5uveAFAlAl3o0z7IPobHqYE0ALvyaz0OmdD0UajjD8VJmvx00RxQrpL0d8O1KpxwJAwHwKr0YQnG3-bR4ZVbjwmydRgVRqDL91xqHCjiNk24Zw" alt="Technician servicing a sedan in a modern OilPeaks-managed oil change bay" class="w-full h-[360px] md:h-[460px] object-cover">
          </div>
          <!-- Operational Proof Strip -->
          <div class="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-light-outline-variant border-t border-light-outline-variant bg-light-surface-container-lowest">
            <div class="p-gutter-lg flex flex-col gap-1">
              <span class="font-headline text-headline-md text-light-on-surface tabular-nums" data-design-text-token="headline-md">30 sec</span>
              <span class="font-body text-body-md text-light-on-surface-variant" data-design-text-token="body-md">Average bay-to-WhatsApp invoice time</span>
            </div>
            <div class="p-gutter-lg flex flex-col gap-1">
              <span class="font-headline text-headline-md text-light-on-surface tabular-nums" data-design-text-token="headline-md">100%</span>
              <span class="font-body text-body-md text-light-on-surface-variant" data-design-text-token="body-md">Works offline during internet outages</span>
            </div>
            <div class="p-gutter-lg flex flex-col gap-1">
              <span class="font-headline text-headline-md text-light-on-surface tabular-nums" data-design-text-token="headline-md">5W-30 / 20W-50</span>
              <span class="font-body text-body-md text-light-on-surface-variant" data-design-text-token="body-md">Stock tracked by brand, grade &amp; drum</span>
            </div>
            <div class="p-gutter-lg flex flex-col gap-1">
              <span class="font-headline text-headline-md text-light-on-surface tabular-nums" data-design-text-token="headline-md">PKR 5,000</span>
              <span class="font-body text-body-md text-light-on-surface-variant" data-design-text-token="body-md">Monthly plans with zero hidden fees</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Feature Bento Grid -->
    <section id="features" class="py-16 lg:py-20 bg-light-surface">
      <div class="max-w-[1200px] mx-auto px-gutter-lg">
        <div class="max-w-2xl mb-10">
          <h2 class="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface mb-3 text-balance" data-design-text-token="headline-lg">
            Purpose-built for automotive service bays, not grocery stores.
          </h2>
          <p class="font-body text-body-lg text-light-on-surface-variant text-pretty" data-design-text-token="body-lg">
            Every workflow matches how lube shops, tyre centres, and car wash stations actually operate on the floor.
          </p>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-stretch">
          <!-- Large Bento Card: Plate & Mileage Lookup -->
          <article data-component-id="card-elevated" data-component-type="card" data-component-variant="outlined" class="lg:col-span-7 rounded border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl flex flex-col justify-between gap-gutter-lg">
            <div class="flex flex-col gap-gutter-sm">
              <div class="flex items-center justify-between gap-gutter-sm">
                <span class="inline-flex items-center gap-1.5 font-label text-label-sm text-light-primary uppercase tracking-wider" data-design-text-token="label-sm">
                  <span class="material-symbols-outlined text-[16px]" aria-hidden="true">directions_car</span>
                  Vehicle History
                </span>
                <span class="font-mono text-mono-md px-2 py-0.5 rounded bg-light-surface-container text-light-on-surface border border-light-outline-variant tabular-nums" data-design-text-token="mono-md">LEA-2048</span>
              </div>
              <h3 class="font-headline text-headline-md text-light-on-surface" data-design-text-token="headline-md">
                Instant plate &amp; mileage lookup
              </h3>
              <p class="font-body text-body-md text-light-on-surface-variant max-w-prose" data-design-text-token="body-md">
                Type a plate number as the car pulls into the bay. Instantly see the owner&#39;s name, last oil grade, filter size, current odometer reading, and next recommended change.
              </p>
            </div>

            <!-- Interactive Mini Plate Preview -->
            <div class="rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
              <div class="flex flex-wrap items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant">
                <div>
                  <p class="font-title text-title-md text-light-on-surface" data-design-text-token="title-md">Toyota Corolla GLi (2021)</p>
                  <p class="font-body text-body-md text-light-on-surface-variant" data-design-text-token="body-md">Owner: Abid Abdullah · 0320-5630222</p>
                </div>
                <span class="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm" data-design-text-token="label-sm">Regular Customer</span>
              </div>
              <div class="grid grid-cols-3 gap-gutter-md pt-gutter-sm">
                <div>
                  <span class="block font-label text-label-sm text-light-on-surface-variant" data-design-text-token="label-sm">Last Oil Grade</span>
                  <span class="font-label text-label-lg text-light-on-surface" data-design-text-token="label-lg">Shell Helix 5W-30</span>
                </div>
                <div>
                  <span class="block font-label text-label-sm text-light-on-surface-variant" data-design-text-token="label-sm">Last Mileage</span>
                  <span class="font-mono text-mono-md text-light-on-surface tabular-nums" data-design-text-token="mono-md">48,200 km</span>
                </div>
                <div>
                  <span class="block font-label text-label-sm text-light-on-surface-variant" data-design-text-token="label-sm">Next Due</span>
                  <span class="font-mono text-mono-md text-light-secondary tabular-nums" data-design-text-token="mono-md">53,200 km</span>
                </div>
              </div>
            </div>
          </article>

          <!-- Medium Bento Card: WhatsApp Invoices & Reminders -->
          <article data-component-id="card-elevated" data-component-type="card" data-component-variant="outlined" class="lg:col-span-5 rounded border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl flex flex-col justify-between gap-gutter-lg">
            <div class="flex flex-col gap-gutter-sm">
              <span class="inline-flex items-center gap-1.5 font-label text-label-sm text-light-primary uppercase tracking-wider" data-design-text-token="label-sm">
                <span class="material-symbols-outlined text-[16px]" aria-hidden="true">chat</span>
                WhatsApp Automation
              </span>
              <h3 class="font-headline text-headline-md text-light-on-surface" data-design-text-token="headline-md">
                PDF bills &amp; automated reminders
              </h3>
              <p class="font-body text-body-md text-light-on-surface-variant" data-design-text-token="body-md">
                Send itemized PDF invoices straight to your customer&#39;s WhatsApp in one tap. OilPeaks automatically follows up when their 5,000 km interval arrives.
              </p>
            </div>
            <div class="rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md flex items-center justify-between gap-gutter-sm">
              <div>
                <p class="font-label text-label-lg text-light-on-surface" data-design-text-token="label-lg">18 reminders scheduled</p>
                <p class="font-body text-body-md text-light-on-surface-variant" data-design-text-token="body-md">Zero manual phone calls needed</p>
              </div>
              <span class="material-symbols-outlined text-success text-[24px]" aria-hidden="true">check_circle</span>
            </div>
          </article>

          <!-- Medium Bento Card: Inventory & Khata -->
          <article data-component-id="card-elevated" data-component-type="card" data-component-variant="outlined" class="lg:col-span-5 rounded border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl flex flex-col justify-between gap-gutter-lg">
            <div class="flex flex-col gap-gutter-sm">
              <span class="inline-flex items-center gap-1.5 font-label text-label-sm text-light-primary uppercase tracking-wider" data-design-text-token="label-sm">
                <span class="material-symbols-outlined text-[16px]" aria-hidden="true">inventory_2</span>
                Stock &amp; Khata Ledger
              </span>
              <h3 class="font-headline text-headline-md text-light-on-surface" data-design-text-token="headline-md">
                Oil drums, filters &amp; customer credit
              </h3>
              <p class="font-body text-body-md text-light-on-surface-variant" data-design-text-token="body-md">
                Every invoice deducts bottles or liters automatically. Track fleet credit accounts in the built-in Khata ledger and get low-stock alerts before a shift runs dry.
              </p>
            </div>
            <div class="flex items-center gap-gutter-sm flex-wrap">
              <span class="px-2.5 py-1 rounded bg-light-surface-container-low border border-light-outline-variant font-label text-label-sm text-light-on-surface" data-design-text-token="label-sm">Shell Helix</span>
              <span class="px-2.5 py-1 rounded bg-light-surface-container-low border border-light-outline-variant font-label text-label-sm text-light-on-surface" data-design-text-token="label-sm">ZIC X7</span>
              <span class="px-2.5 py-1 rounded bg-light-surface-container-low border border-light-outline-variant font-label text-label-sm text-light-on-surface" data-design-text-token="label-sm">Total Quartz</span>
              <span class="px-2.5 py-1 rounded bg-light-surface-container-low border border-light-outline-variant font-label text-label-sm text-light-on-surface" data-design-text-token="label-sm">Mobil 1</span>
            </div>
          </article>

          <!-- Wide Bento Card: Multi-Branch & Bay Control -->
          <article id="workflows" data-component-id="card-elevated" data-component-type="card" data-component-variant="outlined" class="lg:col-span-7 rounded border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl flex flex-col justify-between gap-gutter-lg">
            <div class="flex flex-col gap-gutter-sm">
              <span class="inline-flex items-center gap-1.5 font-label text-label-sm text-light-primary uppercase tracking-wider" data-design-text-token="label-sm">
                <span class="material-symbols-outlined text-[16px]" aria-hidden="true">storefront</span>
                Multi-Branch Control
              </span>
              <h3 class="font-headline text-headline-md text-light-on-surface" data-design-text-token="headline-md">
                Manage 1 bay or 10 branches from your phone
              </h3>
              <p class="font-body text-body-md text-light-on-surface-variant max-w-prose" data-design-text-token="body-md">
                Give bay attendants fast billing access while keeping profit margins, supplier costs, and branch transfers locked to owner permissions. Works on any Android phone, tablet, or laptop browser.
              </p>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md pt-gutter-sm border-t border-light-outline-variant">
              <div>
                <p class="font-label text-label-lg text-light-on-surface" data-design-text-token="label-lg">Gulberg Main</p>
                <p class="font-mono text-mono-md text-light-on-surface-variant tabular-nums" data-design-text-token="mono-md">PKR 184,500 today</p>
              </div>
              <div>
                <p class="font-label text-label-lg text-light-on-surface" data-design-text-token="label-lg">DHA Phase 5</p>
                <p class="font-mono text-mono-md text-light-on-surface-variant tabular-nums" data-design-text-token="mono-md">PKR 142,800 today</p>
              </div>
              <div>
                <p class="font-label text-label-lg text-light-on-surface" data-design-text-token="label-lg">Johar Town</p>
                <p class="font-mono text-mono-md text-light-on-surface-variant tabular-nums" data-design-text-token="mono-md">PKR 96,200 today</p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Transparent Pricing -->
    <section id="pricing" class="py-16 lg:py-20 bg-light-surface-container-low border-t border-light-outline-variant">
      <div class="max-w-[1200px] mx-auto px-gutter-lg">
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md mb-10">
          <div>
            <h2 class="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface mb-2" data-design-text-token="headline-lg">
              Simple monthly pricing in PKR
            </h2>
            <p class="font-body text-body-lg text-light-on-surface-variant" data-design-text-token="body-lg">
              Every plan includes vehicle history, Khata ledger, and oil inventory. No long-term lock-in.
            </p>
          </div>
          <span class="font-label text-label-sm text-light-on-surface-variant" data-design-text-token="label-sm">
            WhatsApp &amp; SMS billed at actuals
          </span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-gutter-md items-stretch">
          <!-- Starter -->
          <article data-component-id="card-action" data-component-type="card" data-component-variant="action" class="rounded border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl flex flex-col justify-between gap-gutter-lg h-full">
            <div class="flex flex-col gap-gutter-md">
              <div>
                <h3 class="font-headline text-headline-sm text-light-on-surface" data-design-text-token="headline-sm">Starter</h3>
                <p class="font-body text-body-md text-light-on-surface-variant" data-design-text-token="body-md">For single-bay oil change shops</p>
              </div>
              <p class="font-headline text-headline-lg text-light-on-surface tabular-nums" data-design-text-token="headline-lg">
                PKR 5,000<span class="font-body text-body-md text-light-on-surface-variant">/mo</span>
              </p>
              <ul class="flex flex-col gap-gutter-sm font-body text-body-md text-light-on-surface-variant">
                <li class="flex items-center gap-2">
                  <span class="material-symbols-outlined text-light-primary text-[18px]" aria-hidden="true">check</span>
                  <span>Up to 350 invoices / month</span>
                </li>
                <li class="flex items-center gap-2">
                  <span class="material-symbols-outlined text-light-primary text-[18px]" aria-hidden="true">check</span>
                  <span>1 manager + 1 bay staff login</span>
                </li>
                <li class="flex items-center gap-2">
                  <span class="material-symbols-outlined text-light-primary text-[18px]" aria-hidden="true">check</span>
                  <span>Plate history &amp; offline POS</span>
                </li>
              </ul>
            </div>
            <footer class="pt-gutter-md border-t border-light-outline-variant">
              <a href="#demo" class="w-full inline-flex items-center justify-center px-gutter-md py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-state-change">
                <span data-design-text-token="label-lg">Start with Starter</span>
              </a>
            </footer>
          </article>

          <!-- Growth (Highlighted) -->
          <article data-component-id="card-action" data-component-type="card" data-component-variant="action" class="rounded border-2 border-light-primary bg-light-surface-container-lowest p-gutter-xl flex flex-col justify-between gap-gutter-lg h-full">
            <div class="flex flex-col gap-gutter-md">
              <div class="flex items-center justify-between gap-2">
                <div>
                  <h3 class="font-headline text-headline-sm text-light-on-surface" data-design-text-token="headline-sm">Growth</h3>
                  <p class="font-body text-body-md text-light-on-surface-variant" data-design-text-token="body-md">For busy lube &amp; tyre centres</p>
                </div>
                <span class="px-2.5 py-0.5 rounded-full bg-light-primary/10 text-light-primary font-label text-label-sm whitespace-nowrap" data-design-text-token="label-sm">Most Popular</span>
              </div>
              <p class="font-headline text-headline-lg text-light-on-surface tabular-nums" data-design-text-token="headline-lg">
                PKR 6,500<span class="font-body text-body-md text-light-on-surface-variant">/mo</span>
              </p>
              <ul class="flex flex-col gap-gutter-sm font-body text-body-md text-light-on-surface-variant">
                <li class="flex items-center gap-2">
                  <span class="material-symbols-outlined text-light-primary text-[18px]" aria-hidden="true">check</span>
                  <span>Up to 800 invoices / month</span>
                </li>
                <li class="flex items-center gap-2">
                  <span class="material-symbols-outlined text-light-primary text-[18px]" aria-hidden="true">check</span>
                  <span>3 staff logins with role limits</span>
                </li>
                <li class="flex items-center gap-2">
                  <span class="material-symbols-outlined text-light-primary text-[18px]" aria-hidden="true">check</span>
                  <span>Automated WhatsApp reminders</span>
                </li>
              </ul>
            </div>
            <footer class="pt-gutter-md border-t border-light-outline-variant">
              <a href="#demo" class="w-full inline-flex items-center justify-center px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change">
                <span data-design-text-token="label-lg">Book Growth Demo</span>
              </a>
            </footer>
          </article>

          <!-- Multi-Branch -->
          <article data-component-id="card-action" data-component-type="card" data-component-variant="action" class="rounded border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl flex flex-col justify-between gap-gutter-lg h-full">
            <div class="flex flex-col gap-gutter-md">
              <div>
                <h3 class="font-headline text-headline-sm text-light-on-surface" data-design-text-token="headline-sm">Multi-Branch</h3>
                <p class="font-body text-body-md text-light-on-surface-variant" data-design-text-token="body-md">For chains &amp; high-volume workshops</p>
              </div>
              <p class="font-headline text-headline-lg text-light-on-surface tabular-nums" data-design-text-token="headline-lg">
                PKR 8,500<span class="font-body text-body-md text-light-on-surface-variant">/mo</span>
              </p>
              <ul class="flex flex-col gap-gutter-sm font-body text-body-md text-light-on-surface-variant">
                <li class="flex items-center gap-2">
                  <span class="material-symbols-outlined text-light-primary text-[18px]" aria-hidden="true">check</span>
                  <span>Unlimited invoices &amp; vehicles</span>
                </li>
                <li class="flex items-center gap-2">
                  <span class="material-symbols-outlined text-light-primary text-[18px]" aria-hidden="true">check</span>
                  <span>Stock transfers across branches</span>
                </li>
                <li class="flex items-center gap-2">
                  <span class="material-symbols-outlined text-light-primary text-[18px]" aria-hidden="true">check</span>
                  <span>Consolidated P&amp;L &amp; Khata reports</span>
                </li>
              </ul>
            </div>
            <footer class="pt-gutter-md border-t border-light-outline-variant">
              <a href="#demo" class="w-full inline-flex items-center justify-center px-gutter-md py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-state-change">
                <span data-design-text-token="label-lg">Contact Sales</span>
              </a>
            </footer>
          </article>
        </div>
      </div>
    </section>

    <!-- Bottom CTA -->
    <section id="demo" class="py-16 bg-light-surface border-t border-light-outline-variant">
      <div class="max-w-[1200px] mx-auto px-gutter-lg">
        <div class="rounded border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-gutter-lg">
          <div class="max-w-xl">
            <h2 class="font-headline text-headline-md text-light-on-surface mb-2" data-design-text-token="headline-md">
              See OilPeaks running on your own phone or counter laptop.
            </h2>
            <p class="font-body text-body-md text-light-on-surface-variant" data-design-text-token="body-md">
              We&#39;ll import your existing oil brands and show your team how to issue a WhatsApp invoice in 30 seconds.
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-gutter-sm">
            <a href="/dashboard" class="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change">
              <span data-design-text-token="label-lg">Open Live Dashboard</span>
            </a>
          </div>
        </div>
      </div>
    </section>

  </main>

  <!-- Footer -->
  <footer class="bg-light-surface-container-lowest border-t border-light-outline-variant py-gutter-xl">
    <div class="max-w-[1200px] mx-auto px-gutter-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-md">
      <div class="flex items-center gap-2">
        <svg width="22" height="22" viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <rect width="28" height="28" rx="4" fill="#0037B0"></rect>
          <path d="M6 20L12.5 9L16.5 15.5L19.5 11.5L22 20H6Z" fill="#FFFFFF"></path>
          <circle cx="19.5" cy="7.5" r="2.5" fill="#FD651E"></circle>
        </svg>
        <span class="font-headline text-title-md text-light-on-surface" data-design-text-token="title-md">OilPeaks</span>
        <span class="font-body text-body-md text-light-on-surface-variant" data-design-text-token="body-md">· Automotive POS &amp; Lube Shop Software</span>
      </div>
      <p class="font-body text-body-md text-light-on-surface-variant" data-design-text-token="body-md">
        Lahore · Karachi · Islamabad · support@oilpeaks.pk
      </p>
    </div>
  </footer>



`;
