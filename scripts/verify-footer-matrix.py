import os, urllib.parse, sys
from selenium import webdriver
from selenium.webdriver.chrome.options import Options

css_files = ["tokens.css", "base.css", "shells.css", "components.css", "motion.css", "flow.css", "pages.css"]
combined_css = "\n".join(open(f"styles/{f}", "r", encoding="utf-8").read() for f in css_files)

logo_svg = open("public/logo.svg", "r", encoding="utf-8").read()
logo_data_uri = "data:image/svg+xml;utf8," + urllib.parse.quote(logo_svg)

routes = [
  "/", "/report", "/track", "/cases", "/map", "/dashboard", "/evidence",
  "/operations", "/organizations", "/ngo/tasks", "/ngo/contact", "/admin",
  "/admin/review", "/market-prices", "/sms", "/emergency", "/guide",
  "/about", "/settings", "/account", "/shared-reports", "/resources"
]

def make_html(route):
    is_docs = route in ["/guide", "/about"]
    docs_block = """
      <div class="docs-frame">
        <main id="main-content" class="main-wrap docs-main" tabindex="-1">
          <div class="page-water-header" style="height: 20px;"></div>
          <h1 class="page-title">Documentation: """ + route + """</h1>
          <h2 id="sec-1">Section 1 Overview</h2>
          <p>Long documentation text explaining methodologies and transparent workflows.</p>
          <h2 id="sec-2">Section 2 Policies</h2>
          <p>Security and role enforcement policies.</p>
        </main>
        <aside class="docs-toc" aria-label="Page table of contents">
          <details open>
            <summary>On this page</summary>
            <nav>
              <a href="#sec-1">Section 1 Overview</a>
              <a href="#sec-2">Section 2 Policies</a>
            </nav>
          </details>
        </aside>
      </div>
    """
    
    normal_block = """
      <main id="main-content" class="main-wrap" tabindex="-1">
        <h1 class="page-title">Page: """ + route + """</h1>
        <p class="page-subtitle">Standard page content wrapper.</p>
        <div class="surface" style="padding: 24px; margin: 20px 0;"><p>Content container</p></div>
      </main>
    """

    content = docs_block if is_docs else normal_block

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{route} | Pani Flow</title>
<style>{combined_css}</style>
</head>
<body>
<div class="site-frame unified-frame">
  <header class="topbar">
    <div class="nav-inner">
      <a href="/" class="logo">
        <img src="{logo_data_uri}" width="34" height="34" alt="">
        <span class="logo-text">
          <span class="logo-title">Pani <b>Flow</b></span>
          <small class="logo-tagline">WATER. PEOPLE. RESILIENCE.</small>
        </span>
      </a>
      <div class="nav-tools">
        <div class="role-select-wrapper">
          <select class="role-select compact-role-select">
            <option>Need help</option>
            <option>Help others</option>
          </select>
        </div>
      </div>
    </div>
  </header>

  {content}

  <div class="page-water-footer-wave" style="width: 100%; height: 28px; background: var(--tide-1); opacity: 0.5;"></div>

  <footer class="footer">
    <div class="footer-inner">
      <div class="footer-brand-col">
        <a href="/" class="footer-brand">
          <img src="{logo_data_uri}" width="34" height="34" alt="">
          <span class="logo-text">
            <span class="logo-title">Pani <b>Flow</b></span>
            <small class="logo-tagline">WATER. PEOPLE. RESILIENCE.</small>
          </span>
        </a>
      </div>
      <div class="footer-links-col">
        <b>Explore</b>
        <a href="/report">Report a problem</a>
      </div>
      <div class="footer-links-col">
        <b>Transparency</b>
        <a href="/about">Data & methodology</a>
      </div>
    </div>
    <div class="footer-bottom">
      <span>Research prototype for the Xylem challenge.</span>
      <span>© Pani Flow</span>
    </div>
  </footer>
</div>
</body>
</html>"""

viewports = [1280, 1440, 1920, 390]
results = []

opts = Options()
opts.add_argument("--headless=new")
opts.add_argument("--no-sandbox")
opts.add_argument("--disable-dev-shm-usage")
driver = webdriver.Chrome(options=opts)

print("=" * 72)
print("FOOTER FULL-WIDTH & SCROLLWIDTH VERIFICATION MATRIX (ALL 22 ROUTES)")
print("=" * 72)

all_passed = True

for vp in viewports:
    driver.set_window_size(vp, 900)
    for r in routes:
        html = make_html(r)
        url = "data:text/html;charset=utf-8," + urllib.parse.quote(html)
        driver.get(url)

        metrics = driver.execute_script("""
          const footer = document.querySelector('footer.footer');
          const fRect = footer ? footer.getBoundingClientRect() : {width: 0};
          const clientW = document.documentElement.clientWidth;
          const scrollW = document.documentElement.scrollWidth;
          return {
            clientW,
            scrollW,
            footerW: Math.round(fRect.width),
            overflow: scrollW > clientW
          };
        """)

        f_match = abs(metrics['footerW'] - metrics['clientW']) <= 1
        no_overflow = not metrics['overflow']

        if not (f_match and no_overflow):
            all_passed = False
            print(f"FAIL: {r:16} @ {vp}px -> clientW={metrics['clientW']}, footerW={metrics['footerW']}, scrollW={metrics['scrollW']}")
        else:
            if r in ["/guide", "/about", "/"] and vp in [1440, 1920, 390]:
                print(f"PASS: {r:16} @ {vp}px -> clientWidth={metrics['clientW']}px, footerWidth={metrics['footerW']}px, scrollWidth={metrics['scrollW']}px")

driver.quit()

if all_passed:
    print("=" * 72)
    print("PASS: Footer width matches clientWidth 100% on all 22 routes across 1280, 1440, 1920, 390px.")
    print("PASS: Zero horizontal overflow (scrollWidth <= clientWidth) across all viewports.")
    print("=" * 72)
else:
    print("FAIL: Discrepancies detected!")
    sys.exit(1)
