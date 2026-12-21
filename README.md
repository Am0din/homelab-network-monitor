# Homelab Network & Server Rack Cards for Home Assistant

Two zero-dependency, self-contained Lovelace custom cards for visualizing your homelab network topology and physical server rack elevation — complete with **animated dual-bus VLAN routing**, **realistic hardware faceplates**, **live switch / UPS / power / ping telemetry**, **cross-card hover sync**, and a **built-in tabbed Visual Card Editor**.

> **Zero external dependencies.** No build step required for users, no external CDN fonts or scripts, and works out of the box with Home Assistant's **Add Card** picker and **Visual Editor**.

---

## Live Previews

### 1. Network Topology Card (`custom:network-topology-card`)
![Network Topology Card Demo](assets/network-topology-demo.gif)

- **Animated dual-bus VLAN routing:** Cyan left bus for server/virtualization trunks and Emerald right bus for Edge switches & Wi-Fi VLANs.
- **Interactive hover highlighting:** Hovering any switch, AP, or VLAN card highlights its exact matching VLANs/devices and displays a live telemetry popover (CPU, RAM, temperature, uptime, IP, clients).
- **Live health banner & down badges:** Automatically flags offline switches, APs, ping-monitored hosts, or UPS units running on battery.
- **Responsive layout:** Configurable desktop VLAN column count (default `4`), automatically adapts on tablets and mobile.

### 2. Server Rack Card (`custom:server-rack-card`)
![Server Rack Card Demo](assets/server-rack-demo.gif)

- **Realistic CSS/SVG hardware faceplates:** Supports 16 generic rack unit types (`router`, `switch-24`, `switch-16`, `switch-8`, `nas`, `nvr`, `server-1u`, `server-2u`, `server-3u`, `pdu`, `ups-1u`, `ups-2u`, `battery-2u`, `shelf`, `cable-mgmt`, `open`) with blinking port LEDs, optional switch Etherlighting glow, and live UPS LCD readouts.
- **Side telemetry panels:** Whole-rack live power meter (watts + daily/monthly kWh), UPS load & battery bars, monitored switch table, and U-by-U rack elevation legend.
- **Cross-card sync:** When placed alongside the Network Topology Card on the same view, hovering or clicking a switch, host, or UPS highlights the matching device on **both** cards automatically.

### 3. Built-in Visual Card Editor (No JS Editing Required)
![Visual Card Editor Demo](assets/visual-editor-demo.png)

- Click **Edit Dashboard → Edit Card** in Home Assistant to configure every title, switch, AP, VLAN, rack unit, and entity ID through tabbed UI panels with Home Assistant's native searchable **entity pickers**.
- Add, remove, and reorder switches, APs, VLANs, UPS units, ping hosts, and rack units with instant live preview.

---

## Requirements

- **Home Assistant:** `2024.1.0` or newer.
- **Optional Integrations** (every entity is optional — unconfigured entities degrade gracefully to `—`):
  - **Network / Switch / AP Telemetry:** UniFi Network, SNMP, Ubiquiti, Omada, or any integration exposing CPU/RAM/Temp/Uptime/State sensors.
  - **UPS Monitoring:** Network UPS Tools (NUT), APCUPSD, or CyberPower integration.
  - **Host & WAN Reachability:** Home Assistant's built-in **Ping (ICMP)** integration (`binary_sensor.*`).
  - **Rack Power:** Smart plug, Emporia Vue, Shelly, or PDU power/energy sensors (`sensor.*` in W / kWh).

---

## Quick Installation

### Option A: HACS (Recommended)
1. Open **HACS → Frontend** in Home Assistant.
2. Click the **⋮** menu (top right) → **Custom repositories**.
3. Paste your GitHub repository URL and select category **Dashboard** (or **Lovelace**).
4. Click **Add**, find **Homelab Network & Server Rack Cards**, and click **Download**.
5. Reload your browser — both cards will appear in **Add Card**!

### Option B: Manual Installation
Copy `dist/homelab-network-rack-cards.js` (or the individual files `dist/network-topology-card.js` and `dist/server-rack-card.js`) to your Home Assistant `/config/www/` folder and register the resource under **Settings → Dashboards → Resources** as a **JavaScript Module**:

```yaml
url: /local/homelab-network-rack-cards.js
type: module
```

For a full beginner-friendly walkthrough (including setting up Ping, NUT, and UniFi entities), see **[HOW-TO-INSTALL.md](HOW-TO-INSTALL.md)**.

---

## Starter Dashboard Example

A complete copy-pasteable full-width panel view combining both cards with cross-card sync is included in **[examples/dashboard-view.yaml](examples/dashboard-view.yaml)**.

---

## Configuration Reference

### Network Topology Card (`custom:network-topology-card`)

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | string | `Home Network Topology` | Card header title |
| `subtitle` | string | `Homelab · live ...` | Header subtitle |
| `theme` | `dark` \| `light` \| `auto` | `dark` | Color theme |
| `animate` | boolean | `true` | Enable animated packets & bus glow |
| `vlan_columns` | number (1–6) | `4` | Desktop VLAN grid column count |
| `rack_power_entity` | entity_id | optional | Whole-rack power sensor (W) |
| `bus_labels` | object | `{ left, right }` | Labels on the cyan & emerald VLAN buses |
| `wan` | object | demo WAN | `name`, `subtitle`, `ping_entity`, `lines` |
| `gateway` | object | demo Gateway | `id`, `name`, `model`, `ip`, `ping_entity`, `lines`, `info` |
| `core` | object | demo Core | `id`, `name`, `model`, `ip`, `accent`, `entities`, `info` |
| `switches` | list | demo switches | Downstream switches with `uplink_from`, `vlan_bus` (`left`/`right`/`none`), `vlans`, `entities` |
| `aps` | list | demo APs | Access points with `vlans` and `entities` |
| `vlans` | list | 12 demo VLANs | VLAN cards with `id`, `name`, `cidr`, `color`, `posture`, `ssid`, `ssid_clients_entity`, `lines` |
| `ups_entities` | list | 2 demo UPS | Header UPS chips (`status`, `load`, `battery`, `runtime`, `power`) |
| `hosts` | list | 6 demo hosts | Bottom ping-monitored host strip (`id`, `name`, `ip`, `ping_entity`) |

### Server Rack Card (`custom:server-rack-card`)

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | string | `Homelab Server Rack · 24U` | Card header title |
| `subtitle` | string | `Live switch, UPS...` | Header subtitle |
| `rack_u` | number (4–48) | `24` | Total rack height in U |
| `theme` | `dark` \| `light` \| `auto` | `dark` | Color theme |
| `animate` | boolean | `true` | Enable LED blink & power rail animations |
| `show_labels` | boolean | `true` | Show faceplate tags & elevation legend |
| `power` | object | demo power | `label`, `watts_entity`, `daily_kwh_entity`, `monthly_kwh_entity` |
| `ups` | list | 2 demo UPS | UPS monitors (`id`, `name`, `model`, `entities`) |
| `switches` | list | 3 demo switches | Switch table rows (`id`, `name`, `u_label`, `entities`) |
| `units` | list | 17 demo units | Rack units (`top`, `bot`, `kind`, `label`, `devs`) |

> **Cross-Card Sync Tip:** Give a switch, UPS, or host the same `id` (e.g. `core`, `agg`, `edge1`, `nas-01`, `pve-01`, `ups-main`) in both cards so hovering on one card highlights the exact same device on the other!

---

## License

MIT License — see [LICENSE](LICENSE).
