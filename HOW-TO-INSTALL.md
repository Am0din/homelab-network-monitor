# How to Install & Configure Homelab Network & Server Rack Cards

This step-by-step guide walks anyone — even first-time custom card users — through installing both cards in Home Assistant, connecting your own entity IDs using the built-in Visual Card Editor, and publishing or customizing the dashboard.

---

## 1. Prerequisites

- **Home Assistant** `2024.1.0` or newer (OS, Container, Supervised, or Core).
- **Optional integrations** for live telemetry (you can start with zero sensors and add them later — the cards render cleanly with demo defaults and show `—` for any unmapped sensor):
  1. **Ping (ICMP)** *(built-in)* — **Settings → Devices & Services → Add Integration → Ping (ICMP)** to create `binary_sensor.*` entities for your WAN target (e.g. `1.1.1.1`), Gateway, NAS, hypervisors, and NVR.
  2. **Switch & AP Telemetry** — e.g. **UniFi Network**, **TP-Link Omada**, or **SNMP** sensors for switch/AP CPU %, memory %, temperature, uptime, and SSID client counts.
  3. **UPS Telemetry** — **Network UPS Tools (NUT)** or **APCUPSD** integration for UPS status, load %, battery %, and runtime.
  4. **Rack Power Telemetry** — Smart plug (Kasa, Shelly, Zooz) or circuit monitor (Emporia Vue) exposing live watts (`W`) and daily/monthly energy (`kWh`).

---

## 2. Installing the Cards

### Method 1: HACS (Easiest — Recommended)
1. Make sure [HACS](https://hacs.xyz/) is installed in your Home Assistant instance.
2. Open **HACS → Frontend**.
3. Click the **⋮** menu in the top-right corner and choose **Custom repositories**.
4. Enter the GitHub repository URL, choose **Dashboard** (or **Lovelace**) as the category, and click **Add**.
5. Search for **Homelab Network & Server Rack Cards** in HACS and click **Download**.
6. Refresh your browser (`Ctrl+F5` or `Cmd+Shift+R`). HACS automatically registers `/hacsfiles/<repo>/homelab-network-rack-cards.js`.

### Method 2: Manual Installation (No HACS)
1. Download `dist/homelab-network-rack-cards.js` (contains both cards in one file) — or download `dist/network-topology-card.js` and `dist/server-rack-card.js` individually.
2. Copy the file(s) into your Home Assistant `/config/www/` folder (create `www/` if it doesn't exist yet).
3. In Home Assistant, go to **Settings → Dashboards → ⋮ (top right) → Resources**.
4. Click **Add Resource**:
   - **URL:** `/local/homelab-network-rack-cards.js`
   - **Resource type:** **JavaScript Module**
5. Click **Create**, then hard-refresh your browser (`Ctrl+F5` / `Cmd+Shift+R`).

---

## 3. Adding the Cards to a Dashboard

1. Open any dashboard and click **Edit Dashboard** (pencil icon, top right).
2. *(Recommended)* Create a dedicated **Panel (1 card)** or **Sections** view so the topology and rack have plenty of horizontal room.
3. Click **+ Add Card**, search for **Network Topology Card** or **Server Rack Card**, and select it.
   - Both cards include built-in demo defaults so you immediately see a working live preview!

---

## 4. Changing Entity IDs (Two Easy Ways)

### Way 1: Built-in Visual Card Editor (No YAML Needed)
![Visual Card Editor](assets/visual-editor-demo.png)

1. Click **Edit** on either card.
2. Use the tabs at the top of the editor:
   - **Network Topology Card tabs:**
     - **General:** Title, subtitle, theme, desktop VLAN columns, bus labels, WAN / Gateway / Core Switch names, IPs, and entity pickers.
     - **Switches & APs:** Add, remove, reorder, and map each switch's `uplink_from`, `vlan_bus` (`Left (Server)` vs `Right (Edge)`), carried VLAN IDs, and CPU/Memory/Ping entities.
     - **VLANs:** Add, remove, reorder VLAN cards, pick their accent color, CIDR subnet, SSID name, and SSID client count sensor.
     - **Ping & UPS:** Map your whole-rack power sensor, UPS units, and bottom ping-monitored hosts.
   - **Server Rack Card tabs:**
     - **General & Power:** Title, subtitle, rack height in U (`4U`–`48U`), theme, animation toggle, and live watts / daily kWh / monthly kWh power sensors.
     - **UPS & Switches:** Map your UPS status/load/battery/runtime sensors and switch telemetry rows.
     - **Rack Units:** Add, remove, reorder rack units, choose each unit's top/bottom U position, pick from 16 realistic faceplate styles, and bind its ping sensor.
3. Click **Save** — Home Assistant automatically saves the clean YAML behind the scenes.

### Way 2: Direct YAML Editing
Click **Show Code Editor** in the card editor and paste or customize the starter template from [`examples/dashboard-view.yaml`](examples/dashboard-view.yaml).

---

## 5. Enabling Cross-Card Sync (Topology ↔ Server Rack)

When both cards are on the same dashboard view (for example, side-by-side in a `horizontal-stack` on desktop — they automatically stack vertically below `1100px` width!):

1. Use matching `id` values in both cards for shared hardware (for example: `core`, `agg`, `edge1`, `gateway`, `nas-01`, `pve-01`, `ups-main`).
2. Hovering any device on the **Network Topology Card** highlights its exact rack unit on the **Server Rack Card**, and vice versa.
3. Clicking any monitored device opens Home Assistant's native **More Info** history dialog for that entity.

---

## 6. Publishing Your Own Fork to GitHub & HACS

This repository is already structured for HACS compliance:
- `hacs.json` points HACS to `dist/homelab-network-rack-cards.js`.
- `README.md` and `LICENSE` are in the repository root.
- When you push to GitHub, create a **GitHub Release** (e.g. `v2.0.0`) so HACS users can pick tagged versions cleanly.

---

## 7. Troubleshooting

| Symptom | Cause & Fix |
| --- | --- |
| `Custom element doesn't exist` | Confirm the resource URL (`/local/homelab-network-rack-cards.js`) is registered as **JavaScript Module**, then hard-refresh (`Ctrl+F5`) or clear mobile app cache (**Settings → Companion App → Debugging → Reset frontend cache**). |
| Telemetry shows `—` | The configured entity ID doesn't exist yet or is `unavailable`. Open the Visual Editor and pick the exact entity from your Home Assistant instance. |
| VLAN bus lines don't show on phone | Intentional! Below `640px` width, the card switches to a compact mobile layout and hides SVG trunk buses so cards stay readable. |
| Updated JS file isn't loading | Append a cache-busting query string in **Dashboard Resources**, e.g. `/local/homelab-network-rack-cards.js?v=2.0.1`. |
