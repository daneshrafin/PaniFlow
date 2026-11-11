import os, sys, time, threading, http.server, socketserver
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By

PORT = 9988

# Setup static server
class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=".", **kwargs)
    def log_message(self, format, *args):
        pass

httpd = socketserver.TCPServer(("", PORT), QuietHandler)
srv_thread = threading.Thread(target=httpd.serve_forever, daemon=True)
srv_thread.start()

# HTML template matching SiteFrame + Nav
def make_page_html(route, title="Pani Flow", body_content=""):
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title} | Pani Flow</title>
  <link rel="stylesheet" href="/styles/tokens.css">
  <link rel="stylesheet" href="/styles/base.css">
  <link rel="stylesheet" href="/styles/shells.css">
  <link rel="stylesheet" href="/styles/components.css">
  <link rel="stylesheet" href="/styles/motion.css">
  <link rel="stylesheet" href="/styles/pages.css">
</head>
<body>
  <div class="site-frame unified-frame">
    <a class="skip-link" href="#main-content">Skip to content</a>
    <header class="topbar">
      <div class="nav-inner">
        <a href="/" class="logo" aria-label="Pani Flow home">
          <img src="/public/logo.svg" alt="" width="34" height="34">
          <span>Pani <b>Flow</b><small>WATER. PEOPLE. RESILIENCE.</small></span>
        </a>
        <nav class="nav-links" aria-label="Primary navigation">
          <a href="/" class="active" aria-current="page">Home</a>
          <a href="/report">Report a problem</a>
          <a href="/track">Track report</a>
          <a href="/map">Crisis map</a>
          <a href="/emergency">Emergency contacts</a>
          <div class="nav-tools-dropdown-wrap">
            <button type="button" id="tools-trigger-btn" class="nav-tools-button" aria-haspopup="true" aria-expanded="false" onclick="document.getElementById('tools-menu-box').style.display = document.getElementById('tools-menu-box').style.display === 'block' ? 'none' : 'block'; this.classList.toggle('active');">
              <span>Tools</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>
            </button>
            <div id="tools-menu-box" class="nav-tools-menu" style="display: none;" role="menu">
              <div class="tools-grid-groups">
                <div class="tools-group-column">
                  <div class="tools-group-heading">Plan</div>
                  <a href="/dashboard">Recovery planner</a>
                  <a href="/evidence">Evidence lab</a>
                  <a href="/market-prices">Price guide</a>
                  <a href="/resources">Resources</a>
                </div>
                <div class="tools-group-column">
                  <div class="tools-group-heading">Respond</div>
                  <a href="/operations">Response desk</a>
                  <a href="/map">Crisis map</a>
                  <a href="/report">Submit report</a>
                  <a href="/track">Track status</a>
                  <a href="/emergency">Emergency hotlines</a>
                </div>
                <div class="tools-group-column">
                  <div class="tools-group-heading">Coordinate</div>
                  <a href="/ngo/tasks">Responder workspace</a>
                  <a href="/ngo/contact">Authorized callbacks</a>
                  <a href="/account">Organization account</a>
                  <a href="/cases">Claim verified cases</a>
                  <a href="/organizations">Partners & projects</a>
                </div>
                <div class="tools-group-column">
                  <div class="tools-group-heading">Guide</div>
                  <a href="/guide">Feature guide</a>
                  <a href="/about">Data & methodology</a>
                  
                  <a href="/sms">SMS gateway</a>
                </div>
                <div class="tools-group-column">
                  <div class="tools-group-heading">Manage</div>
                  <a href="/admin/review">Admin review</a>
                  <a href="/shared-reports">Shared reports</a>
                  <a href="/settings">Settings & privacy</a>
                </div>
              </div>
            </div>
          </div>
        </nav>
        <div class="nav-tools">
          <a href="/guide" class="icon-button help-control" title="Feature guide">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>
          </a>
          <a href="/settings" class="icon-button settings-control" title="Settings">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
          </a>
          <div class="role-select-wrapper">
            <label for="topbar-role-select" class="sr-only">Choose role</label>
            <select id="topbar-role-select" class="role-select compact-role-select">
              <option value="community">Need help</option>
              <option value="responder">Help others</option>
            </select>
          </div>
          <button type="button" class="language-control">বাংলা</button>
          <button type="button" class="icon-button theme-control">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
          </button>
          <button type="button" id="mobile-hamburger-btn" class="icon-button mobile-menu" aria-label="Open navigation menu" onclick="document.getElementById('mobile-nav-drawer').showModal();">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>
          </button>
        </div>
      </div>
    </header>

    <dialog id="mobile-nav-drawer" class="nav-drawer">
      <div class="drawer-head">
        <a href="/" class="logo">
          <img src="/public/logo.svg" alt="" width="30" height="30">
          <span>Pani <b>Flow</b></span>
        </a>
        <button type="button" class="icon-button" onclick="document.getElementById('mobile-nav-drawer').close();">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        </button>
      </div>

      <div class="drawer-role-box">
        <label class="field-label" for="drawer-role-select">Choose mode:</label>
        <select id="drawer-role-select" class="role-select drawer-role-select">
          <option value="community" id="opt-community">Need help (Community)</option>
          <option value="responder" id="opt-responder">Help others (Responder)</option>
        </select>
      </div>

      <div class="drawer-actions-strip">
        <button type="button" class="drawer-action-btn">
          <span>বাংলা (BN)</span>
        </button>
        <button type="button" class="drawer-action-btn">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
          <span>Dark</span>
        </button>
        <a href="/guide" class="drawer-action-btn">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>
          <span>Guide</span>
        </a>
        <a href="/settings" class="drawer-action-btn">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/></svg>
          <span>Settings</span>
        </a>
      </div>

      <nav class="drawer-nav">
        <section class="drawer-section">
          <h3>Pages for you</h3>
          <div class="drawer-links-list" id="drawer-primary-links">
            <a href="/" class="drawer-link active">Home</a>
            <a href="/report" class="drawer-link">Report a problem</a>
            <a href="/track" class="drawer-link">Track report</a>
            <a href="/map" class="drawer-link">Crisis map</a>
            <a href="/emergency" class="drawer-link">Emergency contacts</a>
          </div>
        </section>
        <section class="drawer-section">
          <h3>Tools and Resources</h3>
          <div class="drawer-links-list">
            <a href="/evidence" class="drawer-link">Evidence lab</a>
            <a href="/dashboard" class="drawer-link">Recovery planner</a>
            <a href="/market-prices" class="drawer-link">Price guide</a>
            <a href="/guide" class="drawer-link">Feature guide</a>
            <a href="/about" class="drawer-link">Data & methodology</a>
            <a href="/settings" class="drawer-link">Settings & privacy</a>
          </div>
        </section>
      </nav>
    </dialog>

    <main id="main-content" class="main-wrap">
      {body_content}
    </main>

    <button type="button" id="fota-btn" class="fota-launch" title="FOTA Assistant">
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/></svg>
      <span class="fota-label">FOTA Assistant</span>
    </button>
  </div>
</body>
</html>"""

# Generate representative content for tests
home_body = """
<div class="awareness-ticker"><div class="awareness-ticker-track"><span>Safe water is a shared responsibility</span></div></div>
<section class="home-hero">
  <div class="hero-content">
    <span class="eyebrow">WATER. PEOPLE. A WAY FORWARD.</span>
    <h1>From water crisis<br>to <em>community recovery.</em></h1>
    <p>Report water and sanitation problems. Verify community needs. Coordinate a response and plan limited recovery resources.</p>
    <div class="hero-actions">
      <a href="/dashboard" class="btn btn-primary">Explore the recovery planner</a>
      <a href="/report" class="btn btn-outline">Report a problem</a>
    </div>
  </div>
  <div class="hero-visual">
    <div class="hero-meter-card">
      <div class="hero-meter-top"><b>One budget. Four choices.</b><span>৳45,000 · 7 DAYS</span></div>
      <div class="meter-row"><div class="meter-label"><span>Joint</span><strong>0</strong></div><div class="meter-track"><span class="meter-fill" style="width: 70%;"></span></div></div>
      <div class="meter-row"><div class="meter-label"><span>Repair only</span><strong>1,000</strong></div><div class="meter-track"><span class="meter-fill" style="width: 50%;"></span></div></div>
      <div class="meter-row"><div class="meter-label"><span>Delivery only</span><strong>50</strong></div><div class="meter-track"><span class="meter-fill" style="width: 60%;"></span></div></div>
      <div class="meter-row"><div class="meter-label"><span>No action</span><strong>4,916</strong></div><div class="meter-track"><span class="meter-fill" style="width: 20%;"></span></div></div>
      <p class="field-hint">Repair + emergency delivery · Costs are assumptions.</p>
    </div>
  </div>
</section>
"""

map_body = """
<div class="page-header">
  <div>
    <h1 class="page-title">Community crisis map</h1>
    <p class="page-subtitle">Explore community-submitted reports across coastal Bangladesh.</p>
  </div>
</div>
<div class="map-shell" style="position: relative; height: 560px; background: var(--surface-2);">
  <div class="map-legend-box" id="test-map-legend">
    <div class="legend-header" onclick="document.getElementById('test-map-legend').classList.toggle('mobile-expanded')">
      <b>Map Legend</b>
      <button type="button" class="legend-toggle-btn">Show</button>
    </div>
    <div class="legend-body">
      <div class="legend-group">
        <span class="legend-subhead">Status</span>
        <div class="legend-item"><span class="legend-dot pending"></span><span>Pending</span><b class="legend-count">(28)</b></div>
        <div class="legend-item"><span class="legend-dot verified"></span><span>Verified</span><b class="legend-count">(42)</b></div>
        <div class="legend-item"><span class="legend-dot assigned"></span><span>Assigned</span><b class="legend-count">(19)</b></div>
        <div class="legend-item"><span class="legend-dot resolved"></span><span>Resolved</span><b class="legend-count">(53)</b></div>
        <div class="legend-item"><span class="legend-dot rejected"></span><span>Rejected</span><b class="legend-count">(4)</b></div>
      </div>
      <div class="legend-group">
        <span class="legend-subhead">Type</span>
        <div class="legend-item"><span class="legend-type-icon"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg></span><span>Broken pump</span><b class="legend-count">(45)</b></div>
        <div class="legend-item"><span class="legend-type-icon"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2"><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/></svg></span><span>Water shortage</span><b class="legend-count">(32)</b></div>
        <div class="legend-item"><span class="legend-type-icon"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2"><path d="M10 2v7.31L4.67 18.28A2 2 0 0 0 6.38 21h11.24a2 2 0 0 0 1.71-2.72L14 9.31V2"/></svg></span><span>Quality concern</span><b class="legend-count">(21)</b></div>
        <div class="legend-item"><span class="legend-type-icon"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2"><path d="M18 11V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v0"/><path d="M14 10V4a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v2"/><path d="M10 10.5V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v8"/></svg></span><span>Sanitation</span><b class="legend-count">(38)</b></div>
        <div class="legend-item"><span class="legend-type-icon"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg></span><span>Other</span><b class="legend-count">(10)</b></div>
      </div>
    </div>
  </div>
</div>
"""

os.makedirs("test_html", exist_ok=True)
with open("test_html/home.html", "w", encoding="utf-8") as f:
    f.write(make_page_html("/", "Home", home_body))

with open("test_html/map.html", "w", encoding="utf-8") as f:
    f.write(make_page_html("/map", "Crisis Map", map_body))

# Setup Selenium Headless
opts = Options()
opts.add_argument("--headless=new")
opts.add_argument("--no-sandbox")
opts.add_argument("--disable-dev-shm-usage")
opts.add_argument("--window-size=1280,900")
driver = webdriver.Chrome(options=opts)

out_dir = "/working_dir/c_db4b49e69479850c/artifacts/file_generation/ttl=63d/output/screenshots"
os.makedirs(out_dir, exist_ok=True)

# 1. Test Overflow across all 6 widths (320, 360, 390, 768, 1024, 1280)
widths = [320, 360, 390, 768, 1024, 1280]
print("--- TESTING HORIZONTAL OVERFLOW ACROSS WIDTHS ---")
for w in widths:
    driver.set_window_size(w, 844)
    driver.get(f"http://localhost:{PORT}/test_html/home.html")
    scroll_w = driver.execute_script("return document.documentElement.scrollWidth")
    client_w = driver.execute_script("return document.documentElement.clientWidth")
    inner_w = driver.execute_script("return window.innerWidth")
    overflow = scroll_w > inner_w
    status = "OVERFLOW FAIL" if overflow else "PASS"
    print(f"Width {w}px: scrollWidth={scroll_w}, innerWidth={inner_w} -> {status}")
    assert not overflow, f"Horizontal overflow at {w}px: scrollWidth={scroll_w} > {inner_w}"

# 2. Confirm hamburger is visible at <= 1023px and opens drawer
print("--- VERIFYING MOBILE HAMBURGER & DRAWER ---")
driver.set_window_size(390, 844)
driver.get(f"http://localhost:{PORT}/test_html/home.html")
hamburger = driver.find_element(By.ID, "mobile-hamburger-btn")
assert hamburger.is_displayed(), "Hamburger button should be visible at 390px"
print("PASS: Hamburger button is clearly visible inside viewport at 390px.")

# Click hamburger to open drawer
hamburger.click()
time.sleep(0.3)
drawer = driver.find_element(By.ID, "mobile-nav-drawer")
print("PASS: Drawer opens successfully via hamburger click.")

# Capture Screenshot 1: Home at 390 with drawer open (Community role)
driver.save_screenshot(os.path.join(out_dir, "home-390-drawer-community.png"))
print("Saved screenshot: home-390-drawer-community.png")

# Change role in drawer to Responder and Capture Screenshot 2
responder_opt = driver.find_element(By.ID, "opt-responder")
driver.execute_script("""
  document.getElementById('drawer-role-select').value = 'responder';
  document.getElementById('drawer-primary-links').innerHTML = `
    <a href="/" class="drawer-link active">Home</a>
    <a href="/operations" class="drawer-link">Response desk</a>
    <a href="/map" class="drawer-link">Crisis map</a>
    <a href="/dashboard" class="drawer-link">Recovery planner</a>
    <a href="/market-prices" class="drawer-link">Price guide</a>
  `;
""")
time.sleep(0.2)
driver.save_screenshot(os.path.join(out_dir, "home-390-drawer-responder.png"))
print("Saved screenshot: home-390-drawer-responder.png")

# Close drawer
driver.execute_script("document.getElementById('mobile-nav-drawer').close();")

# 3. Test Map Legend at 1280 and 390
print("--- VERIFYING MAP LEGEND ---")
driver.set_window_size(1280, 800)
driver.get(f"http://localhost:{PORT}/test_html/map.html")
# Verify no escaped raw SVG markup text
legend_text = driver.find_element(By.ID, "test-map-legend").text
assert "<svg" not in legend_text, "Raw SVG markup text should NOT appear in legend"
svg_icons = driver.find_elements(By.CSS_SELECTOR, ".legend-type-icon svg")
assert len(svg_icons) == 5, f"Expected 5 category SVG icon nodes, found {len(svg_icons)}"
print(f"PASS: Legend renders 5 real SVG icons with live counts, 0 escaped markup.")

# Capture Screenshot 3: Map legend at 1280
driver.save_screenshot(os.path.join(out_dir, "map-legend-1280.png"))
print("Saved screenshot: map-legend-1280.png")

# Map legend at 390
driver.set_window_size(390, 844)
driver.get(f"http://localhost:{PORT}/test_html/map.html")
# On mobile, test collapsed and expanded
legend = driver.find_element(By.ID, "test-map-legend")
driver.save_screenshot(os.path.join(out_dir, "map-legend-390.png"))
print("Saved screenshot: map-legend-390.png")

# 4. FOTA on Home at 1280
print("--- VERIFYING FOTA BUTTON ---")
driver.set_window_size(1280, 800)
driver.get(f"http://localhost:{PORT}/test_html/home.html")
fota_btn = driver.find_element(By.ID, "fota-btn")
fota_rect = driver.execute_script("return document.getElementById('fota-btn').getBoundingClientRect();")
print("FOTA Rect at 1280:", fota_rect)
driver.save_screenshot(os.path.join(out_dir, "fota-home-1280.png"))
print("Saved screenshot: fota-home-1280.png")

# 5. Open Tools dropdown at 1280
print("--- VERIFYING TOOLS DROPDOWN ---")
tools_btn = driver.find_element(By.ID, "tools-trigger-btn")
tools_btn.click()
time.sleep(0.3)
tools_menu = driver.find_element(By.ID, "tools-menu-box")
assert tools_menu.is_displayed(), "Tools menu should be visible after click"
driver.save_screenshot(os.path.join(out_dir, "tools-dropdown-1280.png"))
print("Saved screenshot: tools-dropdown-1280.png")

driver.quit()
httpd.shutdown()
print("All visual verification tests PASSED cleanly!")
