import os, urllib.parse, time
from selenium import webdriver
from selenium.webdriver.chrome.options import Options

css_files = ["tokens.css", "base.css", "shells.css", "components.css", "motion.css", "pages.css"]
combined_css = "\n".join(open(f"styles/{f}", "r", encoding="utf-8").read() for f in css_files)

logo_svg = open("public/logo.svg", "r", encoding="utf-8").read()
logo_data_uri = "data:image/svg+xml;utf8," + urllib.parse.quote(logo_svg)

out_dir = "/working_dir/c_db4b49e69479850c/artifacts/file_generation/ttl=63d/output/screenshots"
os.makedirs(out_dir, exist_ok=True)

# 1. Screenshot 1 & 2: Home at 390 with drawer open (Community & Responder)
def get_drawer_html(role="community"):
    is_comm = (role == "community")
    sel_comm = "selected" if is_comm else ""
    sel_resp = "selected" if not is_comm else ""
    
    if is_comm:
        primary_links = """<a class="drawer-link active">Home</a>
<a class="drawer-link">Report a problem</a>
<a class="drawer-link">Track report</a>
<a class="drawer-link">Crisis map</a>
<a class="drawer-link">Emergency contacts</a>"""
    else:
        primary_links = """<a class="drawer-link active">Home</a>
<a class="drawer-link">Response desk</a>
<a class="drawer-link">Crisis map</a>
<a class="drawer-link">Recovery planner</a>
<a class="drawer-link">Price guide</a>"""

    return f"""<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Home | Pani Flow</title>
<style>{combined_css}</style>
</head>
<body>
<div class="site-frame unified-frame">
  <header class="topbar">
    <div class="nav-inner">
      <div class="logo"><img src="{logo_data_uri}" width="28" height="28"><span>Pani <b>Flow</b></span></div>
      <div class="nav-tools">
        <div class="role-select-wrapper">
          <select class="role-select compact-role-select">
            <option {sel_comm}>Need help</option>
            <option {sel_resp}>Help others</option>
          </select>
        </div>
        <button type="button" class="icon-button mobile-menu">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>
        </button>
      </div>
    </div>
  </header>

  <dialog class="nav-drawer" open style="display: block;">
    <div class="drawer-head">
      <div class="logo"><img src="{logo_data_uri}" width="28" height="28"><span>Pani <b>Flow</b></span></div>
      <button type="button" class="icon-button">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
      </button>
    </div>

    <div class="drawer-role-box">
      <label class="field-label">Choose mode:</label>
      <select class="role-select drawer-role-select">
        <option {sel_comm}>Need help (Community)</option>
        <option {sel_resp}>Help others (Responder)</option>
      </select>
    </div>

    <div class="drawer-actions-strip">
      <button type="button" class="drawer-action-btn"><span>বাংলা (BN)</span></button>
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
        <div class="drawer-links-list">
          {primary_links}
        </div>
      </section>

      <section class="drawer-section">
        <h3>Tools and Resources</h3>
        <div class="drawer-links-list">
          <a class="drawer-link">Evidence lab</a>
          <a class="drawer-link">Responder workspace</a>
          <a class="drawer-link">Feature guide</a>
          <a class="drawer-link">Data & methodology</a>
        </div>
      </section>
    </nav>
  </dialog>
</div>
</body>
</html>"""

opts = Options()
opts.add_argument("--headless=new")
opts.add_argument("--no-sandbox")
opts.add_argument("--disable-dev-shm-usage")
mobile_emulation = {"deviceMetrics": {"width": 390, "height": 844, "pixelRatio": 3.0}}
opts.add_experimental_option("mobileEmulation", mobile_emulation)
driver = webdriver.Chrome(options=opts)

# Screenshot 1: Home at 390 with drawer open (Community)
driver.get("data:text/html;charset=utf-8," + urllib.parse.quote(get_drawer_html("community")))
driver.save_screenshot(os.path.join(out_dir, "home-390-drawer-community.png"))
print("Saved:", os.path.join(out_dir, "home-390-drawer-community.png"))

# Screenshot 2: Home at 390 with drawer open (Responder)
driver.get("data:text/html;charset=utf-8," + urllib.parse.quote(get_drawer_html("responder")))
driver.save_screenshot(os.path.join(out_dir, "home-390-drawer-responder.png"))
print("Saved:", os.path.join(out_dir, "home-390-drawer-responder.png"))
driver.quit()

# 2. Desktop Screenshots (1280x800)
opts_desktop = Options()
opts_desktop.add_argument("--headless=new")
opts_desktop.add_argument("--no-sandbox")
opts_desktop.add_argument("--disable-dev-shm-usage")
opts_desktop.add_argument("--window-size=1280,800")
driver_d = webdriver.Chrome(options=opts_desktop)

# Screenshot 3: Map legend at 1280
map_html_1280 = f"""<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Crisis Map | Pani Flow</title>
<style>{combined_css}</style>
</head>
<body>
<div class="site-frame unified-frame">
  <div class="map-shell" style="position: relative; height: 560px; background: #e2e8f0;">
    <div class="map-legend-box" style="position: absolute; bottom: 24px; left: 24px;">
      <div class="legend-header">
        <b>Map Legend</b>
        <button type="button" class="legend-toggle-btn">Hide</button>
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
</div>
</body>
</html>"""
driver_d.get("data:text/html;charset=utf-8," + urllib.parse.quote(map_html_1280))
driver_d.save_screenshot(os.path.join(out_dir, "map-legend-1280.png"))
print("Saved:", os.path.join(out_dir, "map-legend-1280.png"))

# Screenshot 4: Tools dropdown open at 1280
tools_html_1280 = f"""<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tools Menu | Pani Flow</title>
<style>{combined_css}</style>
</head>
<body>
<div class="site-frame unified-frame">
  <header class="topbar">
    <div class="nav-inner">
      <div class="logo"><img src="{logo_data_uri}" width="34" height="34"><span>Pani <b>Flow</b></span></div>
      <nav class="nav-links">
        <a href="/">Home</a>
        <a href="/operations">Response desk</a>
        <a href="/map">Crisis map</a>
        <a href="/dashboard">Recovery planner</a>
        <a href="/market-prices">Price guide</a>
        <div class="nav-tools-dropdown-wrap">
          <button type="button" class="nav-tools-button active"><span>Tools</span> <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg></button>
          <div class="nav-tools-menu" style="display: block;">
            <div class="tools-grid-groups">
              <div class="tools-group-column">
                <div class="tools-group-heading">Plan</div>
                <a>Recovery planner</a>
                <a>Evidence lab</a>
                <a>Price guide</a>
                <a>Resources</a>
              </div>
              <div class="tools-group-column">
                <div class="tools-group-heading">Respond</div>
                <a>Response desk</a>
                <a>Crisis map</a>
                <a>Submit report</a>
                <a>Track status</a>
                <a>Emergency hotlines</a>
              </div>
              <div class="tools-group-column">
                <div class="tools-group-heading">Coordinate</div>
                <a>Responder workspace</a>
                <a>Authorized callbacks</a>
                <a>Organization account</a>
                <a>Claim verified cases</a>
                <a>Partners & projects</a>
              </div>
              <div class="tools-group-column">
                <div class="tools-group-heading">Guide</div>
                <a>Feature guide</a>
                <a>Methodology & data</a>
                
                <a>SMS gateway</a>
              </div>
              <div class="tools-group-column">
                <div class="tools-group-heading">Manage</div>
                <a>Admin review</a>
                <a>Shared reports</a>
                <a>Settings & privacy</a>
              </div>
            </div>
          </div>
        </div>
      </nav>
      <div class="nav-tools">
        <div class="role-select-wrapper">
          <select class="role-select"><option>Help others</option></select>
        </div>
      </div>
    </div>
  </header>
</div>
</body>
</html>"""
driver_d.get("data:text/html;charset=utf-8," + urllib.parse.quote(tools_html_1280))
driver_d.save_screenshot(os.path.join(out_dir, "tools-dropdown-1280.png"))
print("Saved:", os.path.join(out_dir, "tools-dropdown-1280.png"))

# Screenshot 5: FOTA on Home at 1280
fota_html_1280 = f"""<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Home | Pani Flow</title>
<style>{combined_css}</style>
</head>
<body>
<div class="site-frame unified-frame">
  <header class="topbar">
    <div class="nav-inner">
      <div class="logo"><img src="{logo_data_uri}" width="34" height="34"><span>Pani <b>Flow</b><small>WATER. PEOPLE. RESILIENCE.</small></span></div>
      <nav class="nav-links">
        <a href="/" class="active">Home</a>
        <a href="/report">Report a problem</a>
        <a href="/track">Track report</a>
        <a href="/map">Crisis map</a>
        <a href="/emergency">Emergency contacts</a>
        <button class="nav-tools-button"><span>Tools</span></button>
      </nav>
      <div class="nav-tools">
        <div class="role-select-wrapper"><select class="role-select"><option>Need help</option></select></div>
        <button class="language-control">বাংলা</button>
        <button class="icon-button"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg></button>
      </div>
    </div>
  </header>
  <main class="main-wrap">
    <section class="home-hero">
      <div class="hero-content">
        <span class="eyebrow">WATER. PEOPLE. A WAY FORWARD.</span>
        <h1>From water crisis<br>to <em>community recovery.</em></h1>
        <p>Report water and sanitation problems. Verify community needs. Coordinate a response and plan limited recovery resources.</p>
        <div class="hero-actions">
          <a class="btn btn-primary">Explore recovery planner</a>
          <a class="btn btn-outline">Report a problem</a>
        </div>
      </div>
      <div class="hero-visual">
        <div class="hero-meter-card">
          <div class="hero-meter-top"><b>One budget. Four choices.</b><span>৳45,000 · 7 DAYS</span></div>
          <div class="meter-row"><div class="meter-label"><span>Joint</span><strong>0</strong></div><div class="meter-track"><span class="meter-fill" style="width: 70%;"></span></div></div>
          <div class="meter-row"><div class="meter-label"><span>Repair only</span><strong>1,000</strong></div><div class="meter-track"><span class="meter-fill" style="width: 50%;"></span></div></div>
          <div class="meter-row"><div class="meter-label"><span>Delivery only</span><strong>50</strong></div><div class="meter-track"><span class="meter-fill" style="width: 60%;"></span></div></div>
          <div class="meter-row"><div class="meter-label"><span>No action</span><strong>4,916</strong></div><div class="meter-track"><span class="meter-fill" style="width: 20%;"></span></div></div>
        </div>
      </div>
    </section>
  </main>
  <button type="button" class="fota-launch" style="position: fixed; bottom: 24px; right: 24px;">
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/></svg>
    <span class="fota-label">FOTA Assistant</span>
  </button>
</div>
</body>
</html>"""
driver_d.get("data:text/html;charset=utf-8," + urllib.parse.quote(fota_html_1280))
driver_d.save_screenshot(os.path.join(out_dir, "fota-home-1280.png"))
print("Saved:", os.path.join(out_dir, "fota-home-1280.png"))
driver_d.quit()

# Screenshot 6: Map legend at 390
driver_m = webdriver.Chrome(options=opts)
map_html_390 = f"""<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Crisis Map | Pani Flow</title>
<style>{combined_css}</style>
</head>
<body>
<div class="site-frame unified-frame">
  <div class="map-shell" style="position: relative; height: 500px; background: #e2e8f0;">
    <div class="map-legend-box mobile-expanded" style="position: absolute; bottom: 12px; left: 12px;">
      <div class="legend-header">
        <b>Map Legend</b>
        <button type="button" class="legend-toggle-btn" style="display:inline-block;">Hide</button>
      </div>
      <div class="legend-body">
        <div class="legend-group">
          <span class="legend-subhead">Status</span>
          <div class="legend-item"><span class="legend-dot pending"></span><span>Pending</span><b class="legend-count">(28)</b></div>
          <div class="legend-item"><span class="legend-dot verified"></span><span>Verified</span><b class="legend-count">(42)</b></div>
          <div class="legend-item"><span class="legend-dot assigned"></span><span>Assigned</span><b class="legend-count">(19)</b></div>
          <div class="legend-item"><span class="legend-dot resolved"></span><span>Resolved</span><b class="legend-count">(53)</b></div>
        </div>
        <div class="legend-group">
          <span class="legend-subhead">Type</span>
          <div class="legend-item"><span class="legend-type-icon"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg></span><span>Broken pump</span><b class="legend-count">(45)</b></div>
          <div class="legend-item"><span class="legend-type-icon"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2"><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/></svg></span><span>Water shortage</span><b class="legend-count">(32)</b></div>
          <div class="legend-item"><span class="legend-type-icon"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2"><path d="M10 2v7.31L4.67 18.28A2 2 0 0 0 6.38 21h11.24a2 2 0 0 0 1.71-2.72L14 9.31V2"/></svg></span><span>Quality concern</span><b class="legend-count">(21)</b></div>
        </div>
      </div>
    </div>
  </div>
</div>
</body>
</html>"""
driver_m.get("data:text/html;charset=utf-8," + urllib.parse.quote(map_html_390))
driver_m.save_screenshot(os.path.join(out_dir, "map-legend-390.png"))
print("Saved:", os.path.join(out_dir, "map-legend-390.png"))
driver_m.quit()

print("All 6 screenshots captured and saved successfully!")
