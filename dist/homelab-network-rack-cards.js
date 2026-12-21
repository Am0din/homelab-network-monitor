/*
 * Homelab Network & Server Rack Cards for Home Assistant (Community Edition — Combined HACS Bundle)
 * Includes: custom:network-topology-card + custom:server-rack-card + built-in Visual Card Editors
 * License: MIT
 */
/*
 * network-topology-card — Animated Network Topology Card for Home Assistant (Community Edition)
 * Zero-dependency Web Component with YAML config, animated dual-bus VLAN routing,
 * live UniFi / UPS / Ping telemetry, cross-card rack sync, and built-in Visual Card Editor.
 * License: MIT
 */
(() => {
  'use strict';
  const VERSION = '2.0.0';
  const CARD_TAG = 'network-topology-card';
  const EDITOR_TAG = 'network-topology-card-editor';
  const XEVENT = 'homelab-infra-highlight';
  const BAD = ['unavailable', 'unknown', 'none', ''];

  // ---------------------------------------------------------------- default stub config (100% generic)
  function createDefaultConfig() {
    return {
      title: 'Home Network Topology',
      subtitle: 'Homelab · live switch, Wi-Fi, UPS & VLAN telemetry',
      theme: 'dark',
      animate: true,
      vlan_columns: 4,
      rack_power_entity: 'sensor.rack_power',
      bus_labels: {
        left: 'Server trunks',
        right: 'Edge & Wi-Fi VLANs',
      },
      wan: {
        name: 'ISP Fiber / Cable',
        subtitle: 'WAN Uplink · 1 Gbps',
        ping_entity: 'binary_sensor.ping_wan',
        lines: [['Primary ISP · DHCP / Static', '']],
      },
      gateway: {
        id: 'gateway',
        name: 'Gateway Router',
        model: 'OPNsense / Firewall',
        ip: '192.168.10.1',
        accent: '#38BDF8',
        ping_entity: 'binary_sensor.ping_gateway',
        lines: [
          ['Inter-VLAN routing · Firewall', ''],
          ['10G SFP+ trunk → Core-Switch', ''],
        ],
        info: [
          ['Role', 'Firewall · Inter-VLAN router'],
          ['LAN Trunk', '10G SFP+ → Core-Switch'],
        ],
      },
      core: {
        id: 'core',
        name: 'Core-Switch',
        model: 'Managed 10G Core Switch',
        ip: '192.168.10.2',
        accent: '#22D3EE',
        entities: {
          state: 'sensor.core_switch_state',
          cpu: 'sensor.core_switch_cpu_utilization',
          mem: 'sensor.core_switch_memory_utilization',
          temp: 'sensor.core_switch_temperature',
          uptime: 'sensor.core_switch_uptime',
        },
        info: [
          ['Role', 'Core aggregation · 10G SFP+'],
          ['Uplink', '10G SFP+ ← Gateway'],
        ],
      },
      switches: [
        {
          id: 'agg',
          name: 'Agg-Switch',
          model: '24-Port Managed Switch',
          ip: '192.168.10.3',
          accent: '#06B6D4',
          uplink_from: 'core',
          uplink_label: '10G SFP+ trunk',
          vlan_bus: 'left',
          vlans: [10, 20, 30, 50, 80, 90, 100, 120],
          entities: {
            state: 'sensor.agg_switch_state',
            cpu: 'sensor.agg_switch_cpu_utilization',
            mem: 'sensor.agg_switch_memory_utilization',
            temp: 'sensor.agg_switch_temperature',
            uptime: 'sensor.agg_switch_uptime',
          },
          lines: [
            ['PVE-01 & PVE-02 · 10G trunks', 'VLAN 10–120'],
            ['NAS-01 & PBS-01 · Storage', 'VLAN 50'],
          ],
          info: [
            ['Role', 'Server & virtualization trunk switch'],
            ['Uplink', '10G SFP+ ← Core-Switch'],
          ],
        },
        {
          id: 'edge1',
          name: 'Edge-Switch1',
          model: '16-Port PoE Switch',
          ip: '192.168.10.4',
          accent: '#34D399',
          uplink_from: 'core',
          uplink_label: '10G SFP+ PoE',
          vlan_bus: 'right',
          vlans: [60, 80, 90],
          entities: {
            state: 'sensor.edge_switch1_state',
            cpu: 'sensor.edge_switch1_cpu_utilization',
            mem: 'sensor.edge_switch1_memory_utilization',
            temp: 'sensor.edge_switch1_temperature',
            uptime: 'sensor.edge_switch1_uptime',
          },
          lines: [
            ['PoE Cameras ×4 · NVR', 'VLAN 90'],
            ['AP-Main & AP-Patio uplinks', 'PoE+'],
          ],
          info: [
            ['Role', 'PoE distribution · Cameras & APs'],
            ['Uplink', '10G SFP+ ← Core-Switch'],
          ],
        },
        {
          id: 'edge2',
          name: 'Edge-Switch2',
          model: '8-Port Managed Switch',
          ip: '192.168.10.5',
          accent: '#34D399',
          uplink_from: 'edge1',
          uplink_label: '1G uplink',
          vlan_bus: 'right',
          vlans: [60, 100],
          entities: {
            state: 'sensor.edge_switch2_state',
            cpu: 'sensor.edge_switch2_cpu_utilization',
            mem: 'sensor.edge_switch2_memory_utilization',
            uptime: 'sensor.edge_switch2_uptime',
          },
          lines: [
            ['Living Room Media & TV', 'VLAN 100'],
            ['Game Consoles & Workstation', 'VLAN 60'],
          ],
          info: [['Location', 'Media Center / Living Room']],
        },
        {
          id: 'edge3',
          name: 'Edge-Switch3',
          model: '8-Port Managed Switch',
          ip: '192.168.10.6',
          accent: '#34D399',
          uplink_from: 'edge1',
          uplink_label: '1G uplink',
          vlan_bus: 'right',
          vlans: [60, 70],
          entities: {
            state: 'sensor.edge_switch3_state',
            cpu: 'sensor.edge_switch3_cpu_utilization',
            mem: 'sensor.edge_switch3_memory_utilization',
            uptime: 'sensor.edge_switch3_uptime',
          },
          lines: [
            ['Home Office Desktops', 'VLAN 60'],
            ['Work Laptop Dock', 'VLAN 70'],
          ],
          info: [['Location', 'Home Office']],
        },
        {
          id: 'garage',
          name: 'Garage-Switch',
          model: '8-Port PoE Switch',
          ip: '192.168.10.7',
          accent: '#10B981',
          unmanaged: false,
          uplink_from: 'edge1',
          uplink_label: 'Fiber uplink',
          vlan_bus: 'right',
          vlans: [10, 90],
          entities: {
            ping: 'binary_sensor.ping_garage_switch',
          },
          lines: [
            ['Exterior Cameras ×2', 'VLAN 90'],
            ['AP-Garage uplink', 'VLAN 10'],
          ],
          info: [['Location', 'Detached Garage']],
        },
      ],
      aps: [
        {
          id: 'ap-main',
          name: 'AP-Main',
          model: 'Wi-Fi 7 Ceiling AP',
          ip: '192.168.10.8',
          vlans: [60, 70, 80, 100, 110],
          entities: {
            state: 'sensor.ap_main_state',
            cpu: 'sensor.ap_main_cpu_utilization',
            mem: 'sensor.ap_main_memory_utilization',
            uptime: 'sensor.ap_main_uptime',
          },
          info: [['Location', 'Main Hallway']],
        },
        {
          id: 'ap-garage',
          name: 'AP-Garage',
          model: 'Wi-Fi 6 Wall AP',
          ip: '192.168.10.9',
          vlans: [60, 70, 80, 100, 110],
          entities: {
            state: 'sensor.ap_garage_state',
            cpu: 'sensor.ap_garage_cpu_utilization',
            mem: 'sensor.ap_garage_memory_utilization',
            uptime: 'sensor.ap_garage_uptime',
          },
          info: [['Location', 'Garage']],
        },
        {
          id: 'ap-patio',
          name: 'AP-Patio',
          model: 'Outdoor Mesh AP',
          ip: '192.168.10.10',
          vlans: [60, 70, 80, 100, 110],
          entities: {
            state: 'sensor.ap_patio_state',
            cpu: 'sensor.ap_patio_cpu_utilization',
            mem: 'sensor.ap_patio_memory_utilization',
            uptime: 'sensor.ap_patio_uptime',
          },
          info: [['Location', 'Back Patio']],
        },
      ],
      vlans: [
        {
          id: 10, name: 'MGMT', color: '#3B82F6', posture: 'Admin only', cidr: '192.168.10.0/24',
          lines: [['Gateway .1 · Switches .2–.7', ''], ['PVE-01 .20 · PVE-02 .21', ''], ['APs .8–.10 · IPMI / iDRAC', '']],
          details: [['Gateway', '192.168.10.1'], ['Infrastructure', 'Switches .2–.7 · APs .8–.10']],
        },
        {
          id: 20, name: 'SERVERS', color: '#14B8A6', posture: 'Internal services', cidr: '192.168.20.0/24',
          lines: [['Home Assistant · DNS ×2', '.20.10–.20'], ['Docker Host · Media · Auth', '.20.30–.50']],
          details: [['Services', 'HA, DNS, Docker, Monitoring']],
        },
        {
          id: 30, name: 'DMZ', color: '#F97316', posture: 'Public-facing', cidr: '192.168.30.0/24',
          lines: [['Reverse Proxy (443)', '.30.10'], ['Public Web / Tunnel', '.30.20']],
          details: [['Isolation', 'No initiate to LAN VLANs']],
        },
        {
          id: 40, name: 'CLUSTER', color: '#8B5CF6', posture: 'L2 direct link', cidr: '192.168.40.0/24',
          lines: [['PVE-01 ↔ PVE-02 Direct', '.40.1 / .40.2'], ['Corosync ring0 · unrouted', '']],
          details: [['Type', 'Direct L2 cable · no gateway']],
        },
        {
          id: 50, name: 'STORAGE', color: '#6366F1', posture: 'Storage & backup', cidr: '192.168.50.0/24',
          lines: [['NAS-01 (SMB / NFS)', '.50.15'], ['PBS-01 Backup Server', '.50.16']],
          details: [['NAS', 'NAS-01 192.168.50.15']],
        },
        {
          id: 60, name: 'TRUSTED', color: '#22C55E', posture: 'Trusted clients', cidr: '192.168.60.0/24',
          ssid: 'Home-WiFi', ssid_clients_entity: 'sensor.wifi_home_clients',
          lines: [['Personal PCs, Laptops', ''], ['Phones & Tablets', '']],
          details: [['SSID', 'Home-WiFi']],
        },
        {
          id: 70, name: 'WORK', color: '#0EA5E9', posture: 'Isolated work', cidr: '192.168.70.0/24',
          ssid: 'Work-WiFi', ssid_clients_entity: 'sensor.wifi_work_clients',
          lines: [['Work Laptops & Docks', ''], ['Internet only · no LAN', '']],
          details: [['SSID', 'Work-WiFi']],
        },
        {
          id: 80, name: 'IOT', color: '#F59E0B', posture: 'Smart home', cidr: '192.168.80.0/24',
          ssid: 'IoT-WiFi', ssid_clients_entity: 'sensor.wifi_iot_clients',
          lines: [['Smart Plugs, Sensors, ESP', ''], ['HA mDNS / local API only', '']],
          details: [['SSID', 'IoT-WiFi']],
        },
        {
          id: 90, name: 'CAMERAS', color: '#EF4444', posture: 'No internet', cidr: '192.168.90.0/24',
          lines: [['PoE IP Cameras ×6', ''], ['NVR-01 Local Recording', '.90.10']],
          details: [['NVR', 'NVR-01 192.168.90.10']],
        },
        {
          id: 100, name: 'MEDIA', color: '#EC4899', posture: 'Streaming & TV', cidr: '192.168.100.0/24',
          ssid: 'Media-WiFi', ssid_clients_entity: 'sensor.wifi_media_clients',
          lines: [['Smart TVs & Apple TV', ''], ['Game Consoles & Cast', '']],
          details: [['SSID', 'Media-WiFi']],
        },
        {
          id: 110, name: 'GUEST', color: '#64748B', posture: 'Client isolated', cidr: '192.168.110.0/24',
          ssid: 'Guest-WiFi', ssid_clients_entity: 'sensor.wifi_guest_clients',
          lines: [['Visitor Phones & Laptops', ''], ['Internet only · isolated', '']],
          details: [['SSID', 'Guest-WiFi']],
        },
        {
          id: 120, name: 'LAB', color: '#A855F7', posture: 'Sandbox', cidr: '192.168.120.0/24',
          lines: [['Test VMs & Experiments', ''], ['Isolated from Trusted', '']],
          details: [['Purpose', 'Homelab testing sandbox']],
        },
      ],
      ups_entities: [
        {
          id: 'ups-main',
          name: 'UPS-Main',
          status: 'sensor.ups_main_status',
          load: 'sensor.ups_main_load',
          battery: 'sensor.ups_main_battery_charge',
          runtime: 'sensor.ups_main_battery_runtime',
          power: 'sensor.ups_main_power',
        },
        {
          id: 'ups-net',
          name: 'UPS-Network',
          status: 'sensor.ups_net_status',
          load: 'sensor.ups_net_load',
          battery: 'sensor.ups_net_battery_charge',
          runtime: 'sensor.ups_net_battery_runtime',
        },
      ],
      hosts: [
        { id: 'pve-01', name: 'PVE-01', ip: '192.168.10.20', kind: 'server', ping_entity: 'binary_sensor.ping_pve_01' },
        { id: 'pve-02', name: 'PVE-02', ip: '192.168.10.21', kind: 'server', ping_entity: 'binary_sensor.ping_pve_02' },
        { id: 'nas-01', name: 'NAS-01', ip: '192.168.50.15', kind: 'nas', ping_entity: 'binary_sensor.ping_nas_01' },
        { id: 'pbs-01', name: 'PBS-01', ip: '192.168.50.16', kind: 'server', ping_entity: 'binary_sensor.ping_pbs_01' },
        { id: 'nvr-01', name: 'NVR-01', ip: '192.168.90.10', kind: 'cam', ping_entity: 'binary_sensor.ping_nvr_01' },
        { id: 'ha-01', name: 'Home-Assistant', ip: '192.168.20.10', kind: 'server', ping_entity: 'binary_sensor.ping_ha' },
      ],
    };
  }

  function deepClone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function mergeConfig(userCfg) {
    const def = createDefaultConfig();
    if (!userCfg || typeof userCfg !== 'object') return def;
    const c = deepClone(def);
    if (userCfg.title != null) c.title = userCfg.title;
    if (userCfg.subtitle != null) c.subtitle = userCfg.subtitle;
    if (userCfg.theme != null) c.theme = userCfg.theme;
    if (userCfg.animate != null) c.animate = userCfg.animate;
    if (userCfg.vlan_columns != null) c.vlan_columns = Math.max(1, Math.min(6, Number(userCfg.vlan_columns) || 4));
    if (userCfg.rack_power_entity !== undefined) c.rack_power_entity = userCfg.rack_power_entity;
    if (userCfg.bus_labels) c.bus_labels = Object.assign({}, c.bus_labels, userCfg.bus_labels);
    if (userCfg.wan) c.wan = Object.assign({}, c.wan, userCfg.wan);
    if (userCfg.gateway) c.gateway = Object.assign({}, c.gateway, userCfg.gateway);
    if (userCfg.core) {
      c.core = Object.assign({}, c.core, userCfg.core);
      c.core.entities = Object.assign({}, def.core.entities, userCfg.core.entities || {});
    }
    if (Array.isArray(userCfg.switches)) c.switches = deepClone(userCfg.switches);
    if (Array.isArray(userCfg.aps)) c.aps = deepClone(userCfg.aps);
    if (Array.isArray(userCfg.vlans)) c.vlans = deepClone(userCfg.vlans);
    if (Array.isArray(userCfg.ups_entities)) c.ups_entities = deepClone(userCfg.ups_entities);
    if (Array.isArray(userCfg.hosts)) c.hosts = deepClone(userCfg.hosts);
    return c;
  }

  // ---------------------------------------------------------------- icons & helpers
  const ICONS = {
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    router: '<rect x="3" y="13" width="18" height="6" rx="2"/><path d="M7 13V8M12 13V6M17 13V9"/><circle cx="7" cy="16" r="1" fill="currentColor"/><circle cx="11" cy="16" r="1" fill="currentColor"/><path d="M15 16h3"/>',
    sw: '<rect x="2.5" y="7" width="19" height="10" rx="2"/><path d="M6 11h2M10 11h2M14 11h2M18 11h.5M6 14h2M10 14h2M14 14h2M18 14h.5"/>',
    wifi: '<path d="M5 12.6a10 10 0 0 1 14 0M8.5 16.1a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r="1.1" fill="currentColor"/>',
    ups: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M13 7l-3.5 5H13l-1.5 5L15 11.5h-3L13 7z" fill="currentColor" stroke="none"/>',
    server: '<rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/><circle cx="7" cy="7" r=".9" fill="currentColor"/><circle cx="7" cy="17" r=".9" fill="currentColor"/><path d="M11 7h6M11 17h6"/>',
    nas: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 4v16M15 4v16"/><circle cx="6.5" cy="17" r=".8" fill="currentColor"/><circle cx="12" cy="17" r=".8" fill="currentColor"/><circle cx="17.5" cy="17" r=".8" fill="currentColor"/>',
    cam: '<rect x="3" y="7" width="13" height="10" rx="2"/><path d="M16 10l5-2.5v9L16 14z"/>',
  };
  const icon = (k, sz = 18) =>
    '<svg viewBox="0 0 24 24" width="' + sz + '" height="' + sz + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[k] || ICONS.sw) + '</svg>';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const CSS = `
  .pills { display: flex; flex-wrap: wrap; gap: 5px; margin: 2px 0 6px; }
  .pill { font-size: 10.5px; padding: 2px 6px; border-radius: 6px; background: rgba(148,163,184,.12); border: 1px solid rgba(148,163,184,.16); color: var(--ntc-sub); white-space: nowrap; }
  .pill b { color: var(--ntc-text); font-weight: 600; margin-left: 2px; }

  :host { display: block; --ntc-bg: #111827; --ntc-surface: #1b2435; --ntc-surface2: #243047; --ntc-border: rgba(148,163,184,.18);
          --ntc-text: #e5e7eb; --ntc-sub: #9aa8bd; --ntc-muted: #6b7a90; --ntc-link: #3b4a63; --ntc-flow: #22d3ee;
          --ntc-ok: #34d399; --ntc-warn: #fbbf24; --ntc-bad: #f87171; --ntc-idle: #64748b; --ntc-shadow: 0 12px 32px rgba(0,0,0,.5);
          font-family: Roboto, "Noto Sans", system-ui, -apple-system, "Segoe UI", sans-serif;
          color: var(--ntc-text); -webkit-font-smoothing: antialiased; }
  :host([data-theme="light"]) { --ntc-bg: #ffffff; --ntc-surface: #f8fafc; --ntc-surface2: #eef2f7; --ntc-border: rgba(15,23,42,.12);
          --ntc-text: #0f172a; --ntc-sub: #475569; --ntc-muted: #64748b; --ntc-link: #94a3b8; --ntc-flow: #0891b2;
          --ntc-ok: #059669; --ntc-warn: #d97706; --ntc-bad: #dc2626; --ntc-shadow: 0 10px 30px rgba(15,23,42,.18); }
  * { box-sizing: border-box; }
  .card { display: block; background: var(--ntc-bg); border-radius: var(--ha-card-border-radius, 12px);
          border: 1px solid var(--ntc-border); overflow: hidden; position: relative; color: var(--ntc-text);
          box-shadow: var(--ha-card-box-shadow, none); }
  .root { padding: 18px 20px 14px; position: relative; background:
          radial-gradient(1100px 380px at 8% -10%, rgba(34,211,238,.07), transparent 60%),
          radial-gradient(900px 380px at 100% 0%, rgba(99,102,241,.08), transparent 60%); }
  .hdr { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; row-gap: 10px; }
  h2, .sub { color: inherit; }
  .hdr.narrow .brand { flex: 1 1 100%; }
  .hdr.narrow .tele { margin-left: 0; justify-content: flex-start; width: 100%; }
  .hdr.narrow h2 { white-space: normal; }
  .hdr.narrow .sub { white-space: normal; }
  .brand { display: flex; align-items: center; gap: 12px; min-width: 0; flex: 0 0 auto; }
  .logo { width: 40px; height: 40px; border-radius: 11px; background: #0b1220; border: 1px solid var(--ntc-border); position: relative; flex: none; }
  .logo i { position: absolute; width: 6px; height: 6px; border-radius: 50%; }
  .logo i:nth-child(1) { left: 17px; top: 9px; background: #38bdf8; } .logo i:nth-child(2) { left: 9px; top: 25px; background: #34d399; } .logo i:nth-child(3) { left: 25px; top: 25px; background: #a78bfa; }
  .logo::before, .logo::after { content: ""; position: absolute; width: 1.5px; height: 13px; background: #cbd5e1; top: 14px; }
  .logo::before { left: 15px; transform: rotate(27deg); } .logo::after { right: 15px; transform: rotate(-27deg); }
  h2 { margin: 0; font-size: 20px; font-weight: 600; letter-spacing: -.2px; line-height: 1.2; white-space: nowrap; }
  .sub { font-size: 12px; color: var(--ntc-sub); margin-top: 3px; white-space: nowrap; }
  .tele { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; justify-content: flex-end; margin-left: auto; max-width: 100%; }
  .chip { display: flex; align-items: center; gap: 6px; height: 36px; padding: 0 10px; border-radius: 10px; background: var(--ntc-surface);
          border: 1px solid var(--ntc-border); font-size: 12px; color: var(--ntc-sub); white-space: nowrap; cursor: default; transition: border-color .2s, transform .2s; }
  .chip b { font-size: 15px; font-weight: 600; color: var(--ntc-text); font-variant-numeric: tabular-nums; }
  .chip .ic { color: #38bdf8; }
  .chip.ups { cursor: pointer; padding: 0 10px; }
  .chip.ups:hover, .chip.hov { border-color: rgba(251,191,36,.6); transform: translateY(-1px); }
  .chip .lbl { font-weight: 600; color: var(--ntc-text); }
  .dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: var(--ntc-idle); flex: none; position: relative; }
  .dot.ok { background: var(--ntc-ok); } .dot.warn { background: var(--ntc-warn); } .dot.bad { background: var(--ntc-bad); }
  .anim .dot.ok::after, .anim .dot.warn::after, .anim .dot.bad::after { content: ""; position: absolute; inset: -3px; border-radius: 50%; border: 2px solid currentColor; opacity: 0; animation: ping 2.2s ease-out infinite; }
  .dot.ok::after { color: var(--ntc-ok); } .dot.warn::after { color: var(--ntc-warn); } .dot.bad::after { color: var(--ntc-bad); animation-duration: 1.2s !important; }
  @keyframes ping { 0% { transform: scale(.5); opacity: .8; } 80%,100% { transform: scale(1.7); opacity: 0; } }
  .sep { width: 1px; height: 24px; background: var(--ntc-border); margin: 0 2px; }
  .topo { position: relative; }
  svg.links { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; z-index: 0; }
  .links .base { fill: none; stroke: var(--ntc-link); stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
  .links .flow { fill: none; stroke: var(--ntc-flow); stroke-width: 2.4; stroke-linecap: round; stroke-dasharray: 3 15; opacity: .95; }
  .anim .links .flow { animation: flow 1.4s linear infinite; }
  @keyframes flow { to { stroke-dashoffset: -18; } }
  .links .pkt { fill: #cffafe; filter: drop-shadow(0 0 4px #22d3ee) drop-shadow(0 0 8px #22d3ee); }
  .links .down .base { stroke: var(--ntc-bad); stroke-dasharray: 5 5; }
  .links .down .flow, .links .down .pkt { display: none; }
  .llabel { position: absolute; transform: translate(-50%, -50%); font-size: 11px; font-weight: 600; color: var(--ntc-sub); background: var(--ntc-bg);
            border: 1px solid var(--ntc-border); border-radius: 999px; padding: 2px 9px; white-space: nowrap; z-index: 1; pointer-events: none; letter-spacing: .1px; }
  .llabel.down { color: var(--ntc-bad); border-color: rgba(248,113,113,.5); }
  .secrow { display: flex; justify-content: space-between; align-items: baseline; }
  .sec { font-size: 11px; font-weight: 700; letter-spacing: 1.6px; color: var(--ntc-muted); text-transform: uppercase; margin: 0 0 8px 2px; }
  .sec.r { margin-right: 2px; letter-spacing: .4px; font-weight: 600; text-transform: none; font-size: 11px; }
  .t1 { display: grid; grid-template-columns: 1fr 1.35fr 1.25fr; gap: 90px; position: relative; z-index: 2; }
  .gap1 { height: 70px; }
  .t2 { display: grid; grid-template-columns: 1.1fr 1.1fr 1fr 1fr .95fr 1.2fr; gap: 16px; position: relative; z-index: 2; align-items: stretch; }
  .gap2 { height: 46px; }
  .node { position: relative; min-width: 0; overflow: hidden; background: var(--ntc-surface); border: 1px solid var(--ntc-border); border-radius: 12px; padding: 12px 14px;
          transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease; cursor: default; min-width: 0; }
  .node.clickable { cursor: pointer; }
  .node:hover, .node.hl { transform: translateY(-2px); border-color: rgba(34,211,238,.6); box-shadow: 0 0 0 1px rgba(34,211,238,.35), 0 8px 24px rgba(0,0,0,.25); }
  .node.xh { transform: translateY(-2px); border-color: #a78bfa; box-shadow: 0 0 0 2px rgba(167,139,250,.6), 0 8px 24px rgba(0,0,0,.25); }
  .node::before { content: ""; position: absolute; left: 12px; right: 12px; top: 0; height: 3px; border-radius: 0 0 3px 3px; background: var(--acc, #60a5fa); opacity: .9; }
  .node.st-bad { border-color: rgba(248,113,113,.75); box-shadow: 0 0 0 1px rgba(248,113,113,.45), 0 0 18px rgba(248,113,113,.25); }
  .node.st-bad::before { background: var(--ntc-bad); }
  .node.st-warn::before { background: var(--ntc-warn); }
  .nh { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .ib { width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; flex: none; color: var(--acc); background: rgba(148,163,184,.10);
        background: color-mix(in srgb, var(--acc) 16%, transparent); }
  .nt { min-width: 0; flex: 1; }
  .nm { font-size: 15px; font-weight: 600; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: flex; align-items: center; gap: 7px; }
  .md { font-size: 11.5px; color: var(--ntc-sub); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ip { font-family: "Roboto Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; color: var(--ntc-sub); background: var(--ntc-surface2); border-radius: 6px; padding: 2px 6px; white-space: nowrap; flex: none; }
  .metrics { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 10px; }
  .m { font-size: 11.5px; color: var(--ntc-sub); background: var(--ntc-surface2); border-radius: 6px; padding: 3px 7px; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .m b { color: var(--ntc-text); font-weight: 600; margin-left: 3px; }
  .m.warn b { color: var(--ntc-warn); }
  .lines { margin-top: 9px; display: grid; gap: 3px; font-size: 11.5px; color: var(--ntc-sub); min-width: 0; }
  .lines div { display: flex; justify-content: space-between; gap: 8px; white-space: nowrap; min-width: 0; }
  .lines div span:first-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .lines b { color: var(--ntc-text); font-weight: 500; flex-shrink: 0; }
  .t2 > .node { padding: 12px 12px 11px; display: flex; flex-direction: column; }
  .t2 .ib { width: 32px; height: 32px; }
  .t2 .nm { font-size: 14px; }
  .t2 .ip { display: none; }
  .t2 .md { font-size: 11px; }
  .t2 .metrics { gap: 5px; }
  .t2 .m { padding: 3px 6px; }
  .aps { display: flex; flex-direction: column; gap: 6px; border: 1px dashed var(--ntc-border); border-radius: 12px; padding: 9px 7px 7px; position: relative; z-index: 2; }
  .aps .cap { position: absolute; top: -8px; left: 12px; font-size: 9.5px; font-weight: 700; letter-spacing: 1.2px; color: var(--ntc-muted); background: var(--ntc-bg); padding: 0 6px; }
  .ap { display: flex; align-items: center; gap: 8px; padding: 5px 8px; border-radius: 9px; flex: 1; }
  .ap::before { display: none; }
  .ap .ib { width: 26px; height: 26px; border-radius: 7px; }
  .ap .nm { font-size: 12.5px; gap: 6px; }
  .ap .md { font-size: 10.5px; }
  .ap .rt { margin-left: auto; font-size: 10.5px; color: var(--ntc-sub); text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; line-height: 1.35; }
  .ap .rt b { color: var(--ntc-text); font-weight: 600; }
  .vgrid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; position: relative; z-index: 2; }
  .topo.aggbus .gap2 { height: 62px; }
  .topo.aggbus .vgrid { padding-top: 20px; row-gap: 26px; }
  .vlan { position: relative; background: var(--ntc-surface); border: 1px solid var(--ntc-border); border-radius: 12px; padding: 11px 12px 10px; min-width: 0; overflow: hidden;
          transition: transform .18s, border-color .18s, box-shadow .18s; }
  .vlan::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 3px; background: var(--vc); }
  .vlan:hover, .vlan.hl { transform: translateY(-2px); border-color: var(--vc); box-shadow: 0 6px 18px rgba(0,0,0,.25); }
  .vlan.xh { border-color: #a78bfa; box-shadow: 0 0 0 2px rgba(167,139,250,.6); }
  .vh { display: flex; align-items: center; gap: 7px; min-width: 0; }
  .vb { font-size: 10px; font-weight: 700; letter-spacing: .6px; color: #fff; background: var(--vc); border-radius: 999px; padding: 2px 7px; white-space: nowrap; }
  .vn { font-size: 13.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .vs { margin-left: auto; font-family: "Roboto Mono", ui-monospace, Menlo, monospace; font-size: 10.5px; color: var(--ntc-sub); white-space: nowrap; }
  .vp { display: flex; align-items: center; gap: 6px; margin: 7px 0 7px; min-width: 0; }
  .tag { font-size: 10.5px; font-weight: 600; border-radius: 999px; padding: 1px 7px; border: 1px solid; white-space: nowrap; }
  .pos { font-size: 10.5px; color: var(--ntc-sub); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .cli { margin-left: auto; font-size: 10.5px; color: var(--ntc-sub); white-space: nowrap; font-variant-numeric: tabular-nums; }
  .cli b { color: var(--ntc-text); font-weight: 600; }
  .vlan ul { list-style: none; margin: 0; padding: 7px 0 0; border-top: 1px solid var(--ntc-border); display: grid; gap: 4px; }
  .vlan li { display: flex; align-items: center; gap: 5px; font-size: 10.5px; color: var(--ntc-sub); min-width: 0; }
  .vlan li i { width: 5px; height: 5px; border-radius: 50%; background: var(--vc); flex: none; }
  .vlan li span.t { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1; }
  .vlan li em { font-style: normal; font-family: "Roboto Mono", ui-monospace, Menlo, monospace; font-size: 10.5px; color: var(--ntc-text); white-space: nowrap; }
  .planned { flex: none; font-size: 9px; font-weight: 700; letter-spacing: .6px; color: #fcd34d; border: 1px solid rgba(252,211,77,.5); background: rgba(252,211,77,.12); border-radius: 999px; padding: 0 5px; }
  :host([data-theme="light"]) .planned { color: #92400e; }
  .foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 12px; flex-wrap: wrap; font-size: 11px; color: var(--ntc-muted); }
  /* health / alert banner */
  .health { display: flex; align-items: center; gap: 10px; min-height: 34px; padding: 5px 14px; border-radius: 10px; margin: -4px 0 14px;
            font-size: 12.5px; border: 1px solid rgba(52,211,153,.35); background: rgba(52,211,153,.08); color: var(--ntc-text); }
  .health .hl-title { font-weight: 700; letter-spacing: .3px; color: var(--ntc-ok); white-space: nowrap; }
  .health .hl-count { font-weight: 600; font-variant-numeric: tabular-nums; color: var(--ntc-text); background: rgba(52,211,153,.16); border-radius: 999px; padding: 1px 9px; white-space: nowrap; }
  .health .hl-sub { color: var(--ntc-sub); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .health .hl-list { display: flex; gap: 6px; flex-wrap: wrap; }
  .health .hl-item { font-weight: 700; color: #fff; background: #dc2626; border-radius: 6px; padding: 1px 8px; white-space: nowrap; }
  .health.alert { border-color: rgba(248,113,113,.8); background: rgba(220,38,38,.16); }
  .health.alert .hl-title { color: #fca5a5; letter-spacing: .8px; }
  .health .hl-ico { width: 18px; height: 18px; border-radius: 50%; display: grid; place-items: center; font-size: 12px; font-weight: 800; flex: none; }
  .health.ok .hl-ico { background: var(--ntc-ok); color: #06281c; }
  .health.alert .hl-ico { background: #ef4444; color: #fff; }
  .anim .health.alert { animation: alertpulse 1.1s ease-in-out infinite; }
  @keyframes alertpulse { 0%,100% { box-shadow: 0 0 0 0 rgba(239,68,68,.0), inset 0 0 0 0 rgba(239,68,68,0); } 50% { box-shadow: 0 0 0 4px rgba(239,68,68,.28), 0 0 22px rgba(239,68,68,.45); } }
  /* DOWN state */
  .anim .node.st-bad, .anim .chip.st-bad, .anim .host.st-bad { animation: downpulse 1.1s ease-in-out infinite; }
  @keyframes downpulse { 0%,100% { box-shadow: 0 0 0 1px rgba(248,113,113,.55), 0 0 6px rgba(248,113,113,.25); border-color: rgba(248,113,113,.7); }
                         50% { box-shadow: 0 0 0 3px rgba(248,113,113,.55), 0 0 24px rgba(248,113,113,.6); border-color: rgba(252,165,165,1); } }
  .dbadge { display: none; position: absolute; top: -9px; right: 10px; z-index: 3; font-size: 9.5px; font-weight: 800; letter-spacing: .8px; color: #fff; background: #dc2626;
            border: 1px solid #fecaca; border-radius: 999px; padding: 1px 7px; line-height: 1.4; box-shadow: 0 2px 6px rgba(0,0,0,.35); }
  .st-bad > .dbadge { display: inline-block; }
  .ap > .dbadge { top: -7px; right: 6px; font-size: 8.5px; padding: 0 5px; }
  .chip { position: relative; }
  .chip > .dbadge { top: -8px; right: -4px; font-size: 8.5px; padding: 0 5px; }
  .chip.st-bad { border-color: rgba(248,113,113,.8); }
  /* host strip */
  .hosts { display: grid; grid-template-columns: repeat(auto-fit, minmax(135px, 1fr)); gap: 8px; position: relative; z-index: 2; }
  .host { position: relative; display: flex; align-items: center; gap: 7px; padding: 7px 8px; border-radius: 10px; background: var(--ntc-surface); border: 1px solid var(--ntc-border);
          min-width: 0; cursor: default; transition: transform .18s, border-color .18s, box-shadow .18s; }
  .host.clickable { cursor: pointer; }
  .host:hover, .host.hl { transform: translateY(-2px); border-color: rgba(34,211,238,.6); box-shadow: 0 0 0 1px rgba(34,211,238,.35); }
  .host.xh { border-color: #a78bfa; box-shadow: 0 0 0 2px rgba(167,139,250,.6); }
  .host .hn { font-size: 12px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: flex; align-items: center; gap: 6px; }
  .host .hs { font-size: 10px; color: var(--ntc-sub); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-family: "Roboto Mono", ui-monospace, Menlo, monospace; }
  .host > .dbadge { top: -8px; right: 4px; font-size: 8.5px; padding: 0 5px; }
  .host.st-bad .hs { color: var(--ntc-bad); }
  .narrow .hosts { grid-template-columns: repeat(3, 1fr); }
  .mid .hosts { grid-template-columns: repeat(6, 1fr); }
  .legend { display: flex; gap: 14px; flex-wrap: wrap; align-items: center; }
  .legend span { display: inline-flex; align-items: center; gap: 6px; }
  .pop { position: absolute; z-index: 20; width: 336px; background: #0b1220; color: #e5e7eb; border: 1px solid rgba(148,163,184,.3); border-radius: 12px;
         box-shadow: var(--ntc-shadow); padding: 12px 14px 10px; pointer-events: none; opacity: 0; transform: translateY(4px) scale(.98); transition: opacity .14s ease, transform .14s ease; font-size: 12px; }
  :host([data-theme="light"]) .pop { background: #ffffff; color: #0f172a; border-color: rgba(15,23,42,.14); }
  .pop.show { opacity: 1; transform: none; }
  .pop .ph { display: flex; align-items: center; gap: 9px; }
  .pop .pn { font-size: 14px; font-weight: 600; line-height: 1.2; white-space: nowrap; }
  .pop .pm { font-size: 11px; color: var(--ntc-sub); margin-top: 2px; white-space: nowrap; }
  .pop .pm span { white-space: nowrap; }
  .pop .pst { margin-left: auto; font-size: 10px; font-weight: 700; letter-spacing: .5px; text-transform: uppercase; padding: 3px 8px; border-radius: 999px; white-space: nowrap; max-width: 150px; }
  .pst.ok { color: var(--ntc-ok); background: rgba(52,211,153,.14); }
  .pst.warn { color: var(--ntc-warn); background: rgba(251,191,36,.14); }
  .pst.bad { color: var(--ntc-bad); background: rgba(248,113,113,.14); }
  .pst.idle { color: var(--ntc-sub); background: rgba(148,163,184,.14); }
  .pop .rows { margin-top: 9px; padding-top: 8px; border-top: 1px solid var(--ntc-border); display: grid; gap: 5px; }
  .pop .r { display: flex; justify-content: space-between; gap: 12px; align-items: baseline; }
  .pop .k { color: var(--ntc-sub); white-space: nowrap; }
  .pop .v { text-align: right; font-weight: 500; font-variant-numeric: tabular-nums; }
  .pop .v.mono { font-family: "Roboto Mono", ui-monospace, Menlo, monospace; font-size: 11.5px; }
  .pop .v.warn { color: var(--ntc-warn); } .pop .v.bad { color: var(--ntc-bad); } .pop .v.ok { color: var(--ntc-ok); }
  .pop .hint { margin-top: 9px; padding-top: 7px; border-top: 1px solid var(--ntc-border); font-size: 10.5px; color: var(--ntc-muted); }
  .bars { display: grid; gap: 6px; margin-top: 9px; padding-top: 8px; border-top: 1px solid var(--ntc-border); }
  .bar .bl { display: flex; justify-content: space-between; font-size: 11px; color: var(--ntc-sub); margin-bottom: 3px; }
  .bar .bl b { color: var(--ntc-text); font-weight: 600; }
  .bar .bt { height: 5px; border-radius: 3px; background: rgba(148,163,184,.22); overflow: hidden; }
  .bar .bf { height: 100%; border-radius: 3px; background: linear-gradient(90deg, #22d3ee, #34d399); transition: width .4s; }
  .bar .bf.warn { background: linear-gradient(90deg, #fbbf24, #f97316); }
  .narrow .t1 { grid-template-columns: 1fr; gap: 12px; }
  .narrow .gap1, .narrow .gap2 { height: 14px; }
  .narrow svg.links, .narrow .labels { display: none; }
  .narrow .t2 { grid-template-columns: repeat(2, 1fr); }
  .narrow .vgrid { grid-template-columns: minmax(0, 1fr); }
  .mid .vgrid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .mid .topo.aggbus .gap2 { height: 62px; }
  .compact .vlan ul { display: none; }
  /* Agg-Switch -> VLAN trunk bus (preview) */
  .links .aggbus .base { stroke: #4f6fa8; stroke-width: 1.8; transition: stroke .18s, stroke-width .18s; }
  .links .aggbus .flow { stroke: #38bdf8; stroke-width: 2.2; opacity: .9; }
  .links .aggbus .pkt { fill: #e0f2fe; }
  .links .aggbus .tap { stroke: #38bdf8; stroke-width: 2; opacity: .75; }
  .links .aggbus .jn { fill: #38bdf8; opacity: .85; }
  .links.agg-hot .aggbus .base { stroke: #22d3ee; stroke-width: 2.8; filter: drop-shadow(0 0 4px rgba(34,211,238,.85)); }
  .links.agg-hot .aggbus .flow { stroke: #a5f3fc; stroke-width: 2.8; opacity: 1; }
  .links.agg-hot .aggbus .tap { stroke: #a5f3fc; opacity: 1; }
  .links.agg-hot .aggbus .jn { fill: #a5f3fc; }
  .llabel.aggbus { color: #7dd3fc; border-color: rgba(56,189,248,.5); transition: color .18s, border-color .18s, box-shadow .18s; }
  .llabel.aggbus.hot { color: #e0f2fe; border-color: rgba(34,211,238,.95); box-shadow: 0 0 10px rgba(34,211,238,.45); }
  .vlan { transition: transform .18s, border-color .18s, box-shadow .18s, opacity .22s, filter .22s; }
  .vlan.aggvlan { border-color: rgba(34,211,238,.9); box-shadow: 0 0 0 2px rgba(34,211,238,.45), 0 0 20px rgba(34,211,238,.3); }
  .vlan.aggdim { opacity: .45; filter: saturate(.55); }
  /* Edge & Wi-Fi -> client VLAN bus (emerald) */
  .links .edgebus .base { stroke: #2f7f6d; stroke-width: 1.8; transition: stroke .18s, stroke-width .18s; }
  .links .edgebus .flow { stroke: #34d399; stroke-width: 2.2; opacity: .9; }
  .links .edgebus .pkt { fill: #d1fae5; filter: drop-shadow(0 0 4px #34d399) drop-shadow(0 0 8px #10b981); }
  .links .edgebus .tap { stroke: #34d399; stroke-width: 2; opacity: .75; }
  .links .edgebus .jn { fill: #34d399; opacity: .85; }
  .links.edge-hot .edgebus .base { stroke: #34d399; stroke-width: 2.8; filter: drop-shadow(0 0 4px rgba(52,211,153,.85)); }
  .links.edge-hot .edgebus .flow { stroke: #a7f3d0; stroke-width: 2.8; opacity: 1; }
  .links.edge-hot .edgebus .tap { stroke: #a7f3d0; opacity: 1; }
  .links.edge-hot .edgebus .jn { fill: #a7f3d0; }
  .llabel.edgebus { color: #6ee7b7; border-color: rgba(52,211,153,.5); transition: color .18s, border-color .18s, box-shadow .18s; }
  .llabel.edgebus.hot { color: #d1fae5; border-color: rgba(52,211,153,.95); box-shadow: 0 0 10px rgba(52,211,153,.45); }
  .vlan.edgevlan { border-color: rgba(52,211,153,.9); box-shadow: 0 0 0 2px rgba(52,211,153,.45), 0 0 20px rgba(52,211,153,.3); }
  .vlan.bothvlan { border-color: rgba(94,234,212,.95); box-shadow: 0 0 0 2px rgba(56,189,248,.5), 0 0 0 4px rgba(52,211,153,.35), 0 0 22px rgba(45,212,191,.35); }
  .node.srcvlan, .ap.srcvlan { border-color: rgba(148,163,184,.7); box-shadow: 0 0 0 2px rgba(148,163,184,.35), 0 6px 18px rgba(0,0,0,.25); }
  .node.srccyan, .ap.srccyan { border-color: rgba(56,189,248,.9); box-shadow: 0 0 0 2px rgba(56,189,248,.4), 0 0 18px rgba(56,189,248,.28); }
  .node.srcedge, .ap.srcedge { border-color: rgba(52,211,153,.9); box-shadow: 0 0 0 2px rgba(52,211,153,.4), 0 0 18px rgba(52,211,153,.28); }
  .aps.srcbox { border-color: rgba(52,211,153,.6); }
  @media (prefers-reduced-motion: reduce) { .anim .links .flow, .anim .dot::after { animation: none !important; } .links .pkt { display: none; } }
  `;

  // ---------------------------------------------------------------- card element
  class NetworkTopologyCard extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this._built = false;
      this._hoverId = null;
      this._hoverEl = null;
      this._onX = (e) => this._externalHighlight(e);
      this._mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
      this._onMq = () => this._applyTheme();
    }

    static getConfigElement() { return document.createElement(EDITOR_TAG); }
    static getStubConfig() { return createDefaultConfig(); }

    setConfig(config) {
      this._rawConfig = config ? deepClone(config) : {};
      this._config = mergeConfig(config);
      this._indexConfig();
      this._built = false;
      this._build();
      if (this._hass) this._update();
    }

    set hass(hass) {
      this._hass = hass;
      if (!this._config) { this._config = createDefaultConfig(); this._indexConfig(); }
      if (!this._built) this._build();
      this._update();
    }
    get hass() { return this._hass; }
    getCardSize() { return 12; }
    getGridOptions() { return { columns: 'full', min_columns: 6, rows: 'auto' }; }

    _indexConfig() {
      const c = this._config;
      this._devMap = {};
      this._devVlans = {};
      this._vlanDevs = {};
      this._cyanVlans = new Set();
      this._edgeVlans = new Set();
      this._leftBusSwitchId = null;

      this._devMap['wan'] = { id: 'wan', kind: 'globe', accent: '#60A5FA', name: c.wan.name, model: c.wan.subtitle || 'WAN', ping: c.wan.ping_entity, lines: c.wan.lines || [], info: [['Link', c.wan.subtitle || 'WAN']] };
      const gwId = c.gateway.id || 'gateway';
      this._gwId = gwId;
      this._devMap[gwId] = { id: gwId, kind: 'router', accent: c.gateway.accent || '#38BDF8', name: c.gateway.name, model: c.gateway.model || 'Router', ip: c.gateway.ip, ping: c.gateway.ping_entity, lines: c.gateway.lines || [], info: c.gateway.info || [] };
      const coreId = c.core.id || 'core';
      this._coreId = coreId;
      this._devMap[coreId] = { id: coreId, kind: 'sw', accent: c.core.accent || '#22D3EE', name: c.core.name, model: c.core.model || 'Core Switch', ip: c.core.ip, ent: c.core.entities || {}, info: c.core.info || [] };

      (c.vlans || []).forEach((v) => { this._vlanDevs[v.id] = []; });

      (c.switches || []).forEach((sw) => {
        const sid = sw.id || ('sw-' + Math.random().toString(36).slice(2, 6));
        const vlans = Array.isArray(sw.vlans) ? sw.vlans.map(Number).filter(Boolean) : [];
        const bus = sw.vlan_bus || (sw.uplink_from === coreId && !this._leftBusSwitchId ? 'left' : 'right');
        if (bus === 'left' && !this._leftBusSwitchId) this._leftBusSwitchId = sid;
        this._devMap[sid] = {
          id: sid, kind: 'sw', accent: sw.accent || (bus === 'left' ? '#06B6D4' : '#34D399'),
          name: sw.name, model: sw.model || 'Switch', ip: sw.ip, unmanaged: !!sw.unmanaged,
          uplink_from: sw.uplink_from || coreId, uplink_label: sw.uplink_label || '',
          vlan_bus: bus, vlans, ent: sw.entities || {}, ping: sw.entities && sw.entities.ping,
          lines: sw.lines || [], info: sw.info || []
        };
        this._devVlans[sid] = vlans;
        vlans.forEach((vid) => {
          if (bus === 'left') this._cyanVlans.add(vid);
          else if (bus === 'right') this._edgeVlans.add(vid);
          if (this._vlanDevs[vid] && !this._vlanDevs[vid].includes(sid)) this._vlanDevs[vid].push(sid);
        });
      });

      (c.aps || []).forEach((ap) => {
        const aid = ap.id || ('ap-' + Math.random().toString(36).slice(2, 6));
        const vlans = Array.isArray(ap.vlans) ? ap.vlans.map(Number).filter(Boolean) : [];
        this._devMap[aid] = {
          id: aid, kind: 'wifi', accent: '#22D3EE', name: ap.name, model: ap.model || 'Access Point',
          ip: ap.ip, vlans, ent: ap.entities || {}, info: ap.info || []
        };
        this._devVlans[aid] = vlans;
        vlans.forEach((vid) => {
          this._edgeVlans.add(vid);
          if (this._vlanDevs[vid] && !this._vlanDevs[vid].includes(aid)) this._vlanDevs[vid].push(aid);
        });
      });

      (c.ups_entities || []).forEach((u) => {
        const uid = u.id || ('ups-' + Math.random().toString(36).slice(2, 6));
        this._devMap[uid] = { id: uid, kind: 'ups', accent: '#FBBF24', name: u.name, ups: u };
      });

      this._hostMap = {};
      (c.hosts || []).forEach((h) => {
        const hid = h.id || ('host-' + Math.random().toString(36).slice(2, 6));
        this._hostMap[hid] = Object.assign({ id: hid, kind: 'server' }, h);
      });
    }

    _stackHost() {
      let n = this;
      while (n) {
        if (n.nodeType === 1 && n.tagName === 'HUI-HORIZONTAL-STACK-CARD') return n;
        if (n.parentNode) n = n.parentNode;
        else { const r = n.getRootNode && n.getRootNode(); n = r && r.host ? r.host : null; }
      }
      return null;
    }
    _syncStack() {
      const hs = this._stackHost();
      if (!hs || !hs.shadowRoot) return;
      const root = hs.shadowRoot.querySelector('#root');
      if (!root) return;
      const w = hs.getBoundingClientRect().width || hs.clientWidth;
      if (!w) return;
      const narrow = w < 1100;
      root.style.flexDirection = narrow ? 'column' : '';
      root.querySelectorAll(':scope > hui-card > *').forEach((c) => {
        c.style.width = narrow ? '100%' : '';
        c.style.flex = narrow ? 'none' : '';
      });
      if (!this._stackRO && window.ResizeObserver) {
        this._stackRO = new ResizeObserver(() => this._syncStack());
        this._stackRO.observe(hs);
      }
    }

    connectedCallback() {
      window.addEventListener(XEVENT, this._onX);
      requestAnimationFrame(() => this._syncStack());
      setTimeout(() => this._syncStack(), 300);
      if (!this._onWinResize) { this._onWinResize = () => this._syncStack(); window.addEventListener('resize', this._onWinResize); }
      if (this._mq && this._mq.addEventListener) this._mq.addEventListener('change', this._onMq);
      if (!this._ro && window.ResizeObserver) {
        this._ro = new ResizeObserver(() => this._layout());
        this._ro.observe(this);
      }
      if (!this._tick) this._tick = setInterval(() => { if (this._hass && this._built) this._update(); }, 60000);
      requestAnimationFrame(() => this._layout());
    }
    disconnectedCallback() {
      window.removeEventListener(XEVENT, this._onX);
      if (this._mq && this._mq.removeEventListener) this._mq.removeEventListener('change', this._onMq);
      if (this._ro) { this._ro.disconnect(); this._ro = null; }
      if (this._tick) { clearInterval(this._tick); this._tick = null; }
    }

    _st(id) { return (id && this._hass && this._hass.states && this._hass.states[id]) || null; }
    _val(id) { const s = this._st(id); if (!s || BAD.includes(String(s.state).toLowerCase())) return null; return String(s.state); }
    _num(id) { const v = this._val(id); if (v == null) return null; const n = parseFloat(v); return Number.isFinite(n) ? n : null; }
    _unit(id) { const s = this._st(id); return (s && s.attributes && s.attributes.unit_of_measurement) || ''; }
    _fmtNum(n, d = 0) { if (n == null || !Number.isFinite(n)) return '—'; return n.toFixed(d); }
    _fmtDur(sec) {
      if (sec == null || !Number.isFinite(sec) || sec < 0) return '—';
      const s = Math.floor(sec), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
      if (d > 0) return d + 'd ' + h + 'h';
      if (h > 0) return h + 'h ' + m + 'm';
      return m + 'm';
    }
    _fmtUptime(id) {
      const s = this._st(id);
      if (!s || BAD.includes(String(s.state).toLowerCase())) return '—';
      const raw = String(s.state), t = Date.parse(raw);
      if (!Number.isNaN(t) && /[-T:]/.test(raw)) return this._fmtDur(Math.max(0, (Date.now() - t) / 1000));
      const n = parseFloat(raw);
      if (Number.isFinite(n)) {
        const u = (this._unit(id) || '').toLowerCase();
        return this._fmtDur(u.startsWith('d') ? n * 86400 : u.startsWith('h') ? n * 3600 : u.startsWith('m') ? n * 60 : n);
      }
      return raw;
    }

    _devStatus(id) {
      const h = this._hostMap[id];
      if (h) {
        const obj = this._st(h.ping_entity);
        if (!obj) return { st: 'idle', label: 'Unmonitored' };
        const st = String(obj.state).toLowerCase();
        if (st === 'on' || st === 'connected' || st === 'home') return { st: 'ok', label: 'Reachable' };
        if (st === 'off' || st === 'disconnected' || st === 'not_home' || BAD.includes(st)) return { st: 'bad', label: 'Offline' };
        return { st: 'idle', label: st };
      }
      const d = this._devMap[id];
      if (!d) return { st: 'idle', label: '—' };
      if (d.ups) {
        const st = (this._val(d.ups.status) || '').toLowerCase();
        const bat = this._num(d.ups.battery);
        if (!st && bat == null) return { st: 'idle', label: 'No data' };
        if (st.includes('ob') || st.includes('battery') || st.includes('lb') || st.includes('off')) return { st: 'bad', label: 'On Battery' };
        return { st: 'ok', label: 'Online' };
      }
      if (d.ping) {
        const obj = this._st(d.ping);
        if (obj) {
          const st = String(obj.state).toLowerCase();
          if (st === 'off' || st === 'disconnected' || BAD.includes(st)) return { st: 'bad', label: 'Offline' };
          if (st === 'on' || st === 'connected') return { st: 'ok', label: 'Online' };
        }
      }
      if (d.ent && (d.ent.state || d.ent.cpu || d.ent.uptime)) {
        const st = (this._val(d.ent.state) || '').toLowerCase();
        if (st) {
          if (st === 'connected' || st === 'online' || st === 'on' || st === 'up') return { st: 'ok', label: 'Connected' };
          if (st === 'disconnected' || st === 'offline' || st === 'off' || st === 'down') return { st: 'bad', label: 'Offline' };
          return { st: 'warn', label: st };
        }
        if (this._num(d.ent.cpu) != null || this._val(d.ent.uptime) != null) return { st: 'ok', label: 'Connected' };
      }
      return { st: d.unmanaged ? 'idle' : 'ok', label: d.unmanaged ? 'Unmanaged' : 'Configured' };
    }

    _applyTheme() {
      const t = this._config.theme;
      const dark = t === 'light' ? false : t === 'dark' ? true : (this._mq ? this._mq.matches : true);
      this.setAttribute('data-theme', dark ? 'dark' : 'light');
    }

    // -------------------------------------------------- build DOM (exact reference classes)
    _build() {
      const c = this._config;
      this._applyTheme();

      const devNode = (d) => {
        const clickable = !!(d.ent || d.ping);
        return '<div class="node' + (clickable ? ' clickable' : '') + '" data-dev="' + esc(d.id) + '" style="--acc:' + esc(d.accent || '#38BDF8') + '">' +
          '<span class="dbadge">DOWN</span>' +
          '<div class="nh"><div class="ib">' + icon(d.kind, 18) + '</div>' +
          '<div class="nt"><div class="nm"><span class="dot" data-led="' + esc(d.id) + '"></span>' + esc(d.name) + '</div>' +
          '<div class="md">' + esc(d.model || '') + '</div></div>' +
          (d.ip && d.id !== 'wan' ? '<span class="ip">' + esc(d.ip) + '</span>' : '') + '</div>' +
          '<div class="body" data-body="' + esc(d.id) + '"></div></div>';
      };

      const apRow = (a) => '<div class="ap node clickable" data-dev="' + esc(a.id) + '" style="--acc:#22D3EE"><span class="dbadge">DOWN</span><div class="ib">' + icon('wifi', 16) + '</div>' +
        '<div class="nt"><div class="nm"><span class="dot" data-led="' + esc(a.id) + '"></span>' + esc(a.name) + '</div><div class="md">' + esc(a.model || '') + (a.ip ? ' · ' + esc(a.ip) : '') + '</div></div>' +
        '<div class="rt" data-body="' + esc(a.id) + '"></div></div>';

      const vlansHtml = (c.vlans || []).map((v) => {
        const sub = v.cidr || v.sub || '';
        const lis = (v.lines || []).map(([t, ip]) => '<li><i></i><span class="t">' + esc(t) + '</span>' + (ip ? '<em>' + esc(ip) + '</em>' : '') + '</li>').join('');
        return '<div class="vlan" data-vlan="' + v.id + '" style="--vc:' + esc(v.color || '#3B82F6') + '"><div class="vh"><span class="vb">VLAN ' + v.id + '</span><span class="vn">' + esc(v.name) + '</span><span class="vs">' + esc(sub) + '</span></div>' +
          '<div class="vp">' + (v.ssid ? '<span class="tag" style="color:' + esc(v.color || '#3B82F6') + ';border-color:' + esc(v.color || '#3B82F6') + '66">' + esc(v.ssid) + '</span>' : '') +
          '<span class="pos">' + esc(v.posture || '') + '</span>' +
          (v.ssid_clients_entity ? '<span class="cli" data-cli="' + v.id + '"></span>' : '') + '</div>' +
          (lis ? '<ul>' + lis + '</ul>' : '') + '</div>';
      }).join('');

      let tele = '';
      if (c.rack_power_entity) tele += '<div class="chip clickable" data-dev="rack">' + icon('ups', 15) + 'Rack power <b data-t="rack">—</b></div>';
      if ((c.vlans || []).some((v) => v.ssid_clients_entity)) tele += '<div class="chip" data-dev="wifi">' + icon('wifi', 15) + 'Wi-Fi clients <b data-t="wifi">—</b></div>';
      tele += '<div class="chip"><span class="dot ok" data-t="onlineled"></span>Devices online <b data-t="online">—</b></div>';
      if (c.ups_entities && c.ups_entities.length) {
        tele += '<div class="sep"></div>';
        c.ups_entities.forEach((u) => {
          tele += '<div class="chip ups clickable" data-dev="' + esc(u.id) + '"><span class="dbadge">BAT</span><span class="dot" data-led="' + esc(u.id) + '"></span><span class="lbl">' + esc(u.name) + '</span><b data-t="ups-' + esc(u.id) + '">—</b><span>load</span></div>';
        });
      }

      const swNodes = (c.switches || []).map((s) => devNode(this._devMap[s.id])).join('');
      const apsBlock = (c.aps && c.aps.length) ? '<div class="aps"><span class="cap">WI-FI ACCESS POINTS</span>' + c.aps.map(apRow).join('') + '</div>' : '';
      const t2Count = (c.switches || []).length + (c.aps && c.aps.length ? 1 : 0);

      const hostsHtml = (c.hosts && c.hosts.length)
        ? '<div style="height:22px"></div><div class="sec">Servers, storage &amp; hosts · ping monitored</div>' +
          '<div class="hosts">' + c.hosts.map((h) => '<div class="host clickable" data-dev="' + esc(h.id) + '"><span class="dbadge">DOWN</span><span class="dot" data-led="' + esc(h.id) + '"></span><div style="min-width:0"><div class="hn">' + esc(h.name) + '</div><div class="hs">' + esc(h.ip || '') + '</div></div></div>').join('') + '</div>'
        : '';

      this.shadowRoot.innerHTML = '<style>' + CSS + '</style><div class="card"><div class="root' + (c.animate === false ? '' : ' anim') + '">' +
        '<div class="hdr"><div class="brand"><div class="logo"><i></i><i></i><i></i></div><div><h2>' + esc(c.title) + '</h2>' +
        '<div class="sub">' + esc(c.subtitle || '') + '</div></div></div><div class="tele">' + tele + '</div></div>' +
        '<div class="health ok" data-health><span class="hl-ico">✓</span><span class="hl-title">All Monitored Online</span><span class="hl-count" data-h="count">—</span><span class="hl-sub" data-h="sub"></span><span class="hl-list" data-h="list"></span></div>' +
        '<div class="topo aggbus">' +
          '<div class="sec">Edge &amp; core</div>' +
          '<div class="t1">' + devNode(this._devMap['wan']) + devNode(this._devMap[this._gwId]) + devNode(this._devMap[this._coreId]) + '</div>' +
          '<div class="gap1"></div>' +
          '<div class="secrow"><div class="sec">Switching &amp; Wi-Fi fabric</div></div>' +
          '<div class="t2" style="grid-template-columns:repeat(' + Math.max(1, (c.switches || []).length) + ', minmax(0, 1fr))' + (c.aps && c.aps.length ? ' minmax(210px, 1.25fr)' : '') + '">' + swNodes + apsBlock + '</div>' +
          '<svg class="links" aria-hidden="true"></svg><div class="labels"></div>' +
          '<div class="gap2"></div>' +
          '<div class="sec">VLAN segmentation · ' + (c.vlans || []).length + ' VLANs</div>' +
          '<div class="vgrid" style="--ntc-vlan-cols:' + (c.vlan_columns || 4) + '">' + vlansHtml + '</div>' +
        '</div>' +
        hostsHtml +
        '<div class="foot"><div class="legend"><span><i class="dot ok"></i>Online</span><span><i class="dot warn"></i>Warning</span><span><i class="dot bad"></i>Offline</span><span><i class="dot"></i>Not monitored</span></div>' +
        '<div>Hover a device or VLAN for live details · click a monitored device for HA history</div></div>' +
        '<div class="pop" role="tooltip"></div>' +
      '</div></div>';

      const root = this.shadowRoot.querySelector('.root');
      root.addEventListener('pointerover', (e) => this._onOver(e));
      root.addEventListener('pointerout', (e) => this._onOut(e));
      root.addEventListener('click', (e) => this._onClick(e));
      this._built = true;
      requestAnimationFrame(() => this._layout());
    }

    // -------------------------------------------------- live update
    _update() {
      if (!this._built) return;
      const sr = this.shadowRoot;
      const c = this._config;
      const down = [];
      let mon = 0, up = 0;

      Object.values(this._devMap).forEach((d) => {
        const s = this._devStatus(d.id);
        const led = sr.querySelector('[data-led="' + window.CSS.escape(d.id) + '"]');
        if (led) led.className = 'dot ' + s.st;
        const node = sr.querySelector('[data-dev="' + window.CSS.escape(d.id) + '"]');
        if (node) node.classList.toggle('st-bad', s.st === 'bad');
        if (s.st !== 'idle') { mon++; if (s.st === 'ok' || s.st === 'warn') up++; else down.push(d); }

        const body = sr.querySelector('[data-body="' + window.CSS.escape(d.id) + '"]');
        if (!body) return;
        if (d.kind === 'wifi') {
          const cpu = this._num(d.ent && d.ent.cpu);
          body.innerHTML = cpu == null ? '<span>—</span>' : '<span><b>' + Math.round(cpu) + '%</b></span>';
        } else {
          let html = '';
          if (d.ent && (d.ent.cpu || d.ent.mem || d.ent.temp)) {
            const pills = [];
            const cpu = this._num(d.ent.cpu), mem = this._num(d.ent.mem), tmp = this._num(d.ent.temp);
            if (d.ent.cpu) pills.push('<span class="pill">CPU <b>' + (cpu == null ? '—' : Math.round(cpu) + '%') + '</b></span>');
            if (d.ent.mem) pills.push('<span class="pill">RAM <b>' + (mem == null ? '—' : Math.round(mem) + '%') + '</b></span>');
            if (d.ent.temp) pills.push('<span class="pill">' + (tmp == null ? '—' : Math.round(tmp) + (this._unit(d.ent.temp) || '°')) + '</span>');
            html += '<div class="pills">' + pills.join('') + '</div>';
          }
          if (d.lines && d.lines.length) {
            html += '<div class="lines">' + d.lines.map(([a, b]) => '<div><span>' + esc(a) + '</span>' + (b ? '<span class="t">' + esc(b) + '</span>' : '') + '</div>').join('') + '</div>';
          }
          if (body.innerHTML !== html) body.innerHTML = html;
        }
      });

      // Rack power & UPS chips
      const rw = sr.querySelector('[data-t="rack"]');
      if (rw && c.rack_power_entity) {
        const w = this._num(c.rack_power_entity);
        rw.textContent = w == null ? '—' : Math.round(w) + ' W';
      }
      (c.ups_entities || []).forEach((u) => {
        const el = sr.querySelector('[data-t="ups-' + window.CSS.escape(u.id) + '"]');
        if (!el) return;
        const ld = this._num(u.load), bt = this._num(u.battery);
        el.textContent = ld != null ? Math.round(ld) + '%' : bt != null ? Math.round(bt) + '%' : '—';
      });

      // Wi-Fi clients
      let wifiTot = 0, anyWifi = false;
      (c.vlans || []).forEach((v) => {
        if (!v.ssid_clients_entity) return;
        const n = this._num(v.ssid_clients_entity);
        const cel = sr.querySelector('[data-cli="' + v.id + '"]');
        if (cel) cel.textContent = n == null ? '' : Math.round(n) + ' cli';
        if (n != null) { wifiTot += Math.round(n); anyWifi = true; }
      });
      const wtot = sr.querySelector('[data-t="wifi"]');
      if (wtot) wtot.textContent = anyWifi ? String(wifiTot) : '—';

      // Hosts
      (c.hosts || []).forEach((h) => {
        const s = this._devStatus(h.id);
        const led = sr.querySelector('[data-led="' + window.CSS.escape(h.id) + '"]');
        if (led) led.className = 'dot ' + s.st;
        const el = sr.querySelector('[data-dev="' + window.CSS.escape(h.id) + '"]');
        if (el) el.classList.toggle('st-bad', s.st === 'bad');
        if (s.st !== 'idle') { mon++; if (s.st === 'ok') up++; else down.push(h); }
      });

      const onl = sr.querySelector('[data-t="online"]');
      if (onl) onl.textContent = up + '/' + mon;
      const onlLed = sr.querySelector('[data-t="onlineled"]');
      if (onlLed) onlLed.className = 'dot ' + (down.length ? 'bad' : 'ok');

      const box = sr.querySelector('[data-health]');
      if (box) {
        const ico = box.querySelector('.hl-ico'), ttl = box.querySelector('.hl-title'), cnt = box.querySelector('[data-h="count"]'), lst = box.querySelector('[data-h="list"]');
        if (down.length) {
          box.className = 'health alert'; ico.textContent = '!'; ttl.textContent = 'DOWN (' + down.length + '):'; cnt.style.display = 'none';
          lst.innerHTML = down.map((d) => '<span class="hl-item" data-dev="' + esc(d.id) + '">' + esc(d.name) + '</span>').join('');
        } else {
          box.className = 'health ok'; ico.textContent = '✓'; ttl.textContent = 'All Monitored Online'; cnt.style.display = ''; cnt.textContent = up + '/' + mon; lst.innerHTML = '';
        }
      }
      if (this._hoverId) this._fillPop(this._hoverId);
    }

    // -------------------------------------------------- SVG links & dual VLAN buses
    _layout() {
      const sr = this.shadowRoot;
      const topo = sr.querySelector('.topo');
      const svg = sr.querySelector('svg.links');
      const wlab = sr.querySelector('.labels');
      if (!topo || !svg || !wlab) return;
      const tb = topo.getBoundingClientRect();
      const W = topo.offsetWidth, H = topo.offsetHeight;
      if (!W || !H) return;
      const scale = tb.width ? tb.width / W : 1;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      svg.setAttribute('width', W);
      svg.setAttribute('height', H);
      if (W < 640) { svg.innerHTML = ''; wlab.innerHTML = ''; return; }

      const rect = (sel) => {
        const el = sr.querySelector(sel);
        if (!el) return null;
        const b = el.getBoundingClientRect();
        return { l: (b.left - tb.left) / scale, t: (b.top - tb.top) / scale, r: (b.right - tb.left) / scale, b: (b.bottom - tb.top) / scale, cx: (b.left + b.right - 2 * tb.left) / (2 * scale), cy: (b.top + b.bottom - 2 * tb.top) / (2 * scale) };
      };
      const f = (n) => n.toFixed(1);
      const animate = this._config.animate !== false;
      let paths = '', pk = '', lab = '', pid = 0;

      const addWire = (d, label, lx, ly, down = false) => {
        const id = 'ntc-w-' + (++pid);
        paths += '<g class="link' + (down ? ' down' : '') + '"><path id="' + id + '" class="base" d="' + d + '"/><path class="flow" d="' + d + '"/></g>';
        if (animate && !down) {
          pk += '<circle class="pkt" r="2.8"><animateMotion dur="2.6s" repeatCount="indefinite" begin="-' + ((pid * 0.43) % 2.4).toFixed(2) + 's"><mpath href="#' + id + '"/></animateMotion></circle>';
        }
        if (label) lab += '<div class="llabel' + (down ? ' down' : '') + '" style="left:' + f(lx) + 'px;top:' + f(ly) + 'px">' + esc(label) + '</div>';
      };

      const rWan = rect('[data-dev="wan"]');
      const rGw = rect('[data-dev="' + window.CSS.escape(this._gwId) + '"]');
      const rCore = rect('[data-dev="' + window.CSS.escape(this._coreId) + '"]');
      if (rWan && rGw) addWire('M' + f(rWan.r) + ',' + f(rWan.cy) + ' H' + f(rGw.l), 'WAN', (rWan.r + rGw.l) / 2, rWan.cy);
      if (rGw && rCore) addWire('M' + f(rGw.r) + ',' + f(rGw.cy) + ' H' + f(rCore.l), '10G Trunk', (rGw.r + rCore.l) / 2, rGw.cy);

      const c = this._config;
      const t2 = rect('.t2');
      const midRowY = (rCore && t2) ? (rCore.b + t2.t) / 2 : 0;

      (c.switches || []).forEach((sw) => {
        const parentId = sw.uplink_from || this._coreId;
        const rp = rect('[data-dev="' + window.CSS.escape(parentId) + '"]');
        const rc = rect('[data-dev="' + window.CSS.escape(sw.id) + '"]');
        if (!rp || !rc) return;
        const sameRow = Math.abs(rp.t - rc.t) < 20;
        let d, lx, ly;
        if (sameRow) {
          const yBus = Math.min(rp.t, rc.t) - 18;
          d = 'M' + f(rp.cx) + ',' + f(rp.t) + ' V' + f(yBus) + ' H' + f(rc.cx) + ' V' + f(rc.t);
          lx = rc.cx; ly = yBus;
        } else {
          d = 'M' + f(rp.cx) + ',' + f(rp.b) + ' V' + f(midRowY) + ' H' + f(rc.cx) + ' V' + f(rc.t);
          lx = rc.cx; ly = midRowY;
        }
        addWire(d, sw.uplink_label || '', lx, ly, this._devStatus(sw.id).st === 'bad');
      });

      const apBox = rect('.aps');
      if (apBox && rCore) {
        const rightParent = (c.switches || []).find((s) => (s.uplink_from === this._coreId || !s.uplink_from) && s.vlan_bus !== 'left');
        const rp = rightParent ? rect('[data-dev="' + window.CSS.escape(rightParent.id) + '"]') : rCore;
        if (rp) {
          const yBus = Math.min(rp.t, apBox.t) - 24;
          addWire('M' + f(rp.cx) + ',' + f(rp.t) + ' V' + f(yBus) + ' H' + f(apBox.cx) + ' V' + f(apBox.t), 'PoE+ APs', apBox.cx, yBus);
        }
      }

      // Dual animated VLAN buses
      const vGrid = rect('.vgrid');
      const vlanIds = (c.vlans || []).map((v) => v.id);
      const vr = {};
      vlanIds.forEach((id) => { const r = rect('[data-vlan="' + id + '"]'); if (r) vr[id] = r; });
      const CYAN = Array.from(this._cyanVlans).filter((id) => vr[id]);
      const EDGE = Array.from(this._edgeVlans).filter((id) => vr[id]);

      if (vGrid && (CYAN.length || EDGE.length)) {
        const rows = [];
        vlanIds.filter((id) => vr[id]).forEach((id) => {
          const top = vr[id].t;
          let row = rows.find((r) => Math.abs(r.t - top) < 12);
          if (!row) { row = { t: top, b: vr[id].b, ids: [] }; rows.push(row); }
          row.b = Math.max(row.b, vr[id].b);
          row.ids.push(id);
        });
        rows.sort((a, b) => a.t - b.t);
        const rowOf = (id) => rows.findIndex((r) => r.ids.includes(id));

        const railTop = rows[0].t - 12;
        const spineL = Math.max(8, vGrid.l - 12);
        const spineR = Math.min(W - 8, vGrid.r + 12);
        const gapAbove = (ri) => (rows[ri - 1].b + rows[ri].t) / 2;
        const gapUsers = {};
        const mark = (ids, bus) => ids.forEach((id) => { const ri = rowOf(id); if (ri > 0) (gapUsers[ri] = gapUsers[ri] || new Set()).add(bus); });
        mark(CYAN, 'c'); mark(EDGE, 'e');
        const OFF = 3.2;
        const gapY = (ri, bus) => { const g = gapAbove(ri); const u = gapUsers[ri]; return (u && u.size === 2) ? (bus === 'c' ? g - OFF : g + OFF) : g; };
        const tapX = (id, bus) => { const both = CYAN.includes(id) && EDGE.includes(id); return vr[id].cx + (both ? (bus === 'c' ? -7 : 7) : 0); };

        const ra = this._leftBusSwitchId ? rect('[data-dev="' + window.CSS.escape(this._leftBusSwitchId) + '"]') : rCore;
        const rp = apBox || t2 || rCore;
        const yLow = t2 ? t2.b + 16 : railTop - 16;

        const buildBus = (ids, bus) => {
          const segs = [];
          const top = ids.filter((id) => rowOf(id) === 0);
          const lower = ids.filter((id) => rowOf(id) > 0);
          if (bus === 'c' && ra) {
            const chan = Math.max(spineL, Math.min(ra.cx, vGrid.l + 40));
            segs.push({ k: 'feed', d: 'M' + f(ra.cx) + ',' + f(ra.b) + ' V' + f(yLow) + ' H' + f(chan) + ' V' + f(railTop) });
            const xs = top.map((id) => tapX(id, bus)).concat([chan, spineL]);
            segs.push({ k: 'rail', d: 'M' + f(Math.min(...xs)) + ',' + f(railTop) + ' H' + f(Math.max(...xs)) });
            top.forEach((id) => segs.push({ k: 'tap', d: 'M' + f(tapX(id, bus)) + ',' + f(railTop) + ' V' + f(vr[id].t - 1) }));
          }
          const byRow = {};
          lower.forEach((id) => { (byRow[rowOf(id)] = byRow[rowOf(id)] || []).push(id); });
          const ris = Object.keys(byRow).map(Number).sort((a, b) => a - b);
          if (bus === 'e' && rp) {
            const lastY = ris.length ? gapY(ris[ris.length - 1], 'e') : railTop;
            segs.push({ k: 'feed', d: 'M' + f(rp.cx) + ',' + f(rp.b) + ' V' + f(yLow) + ' H' + f(spineR) + ' V' + f(lastY) });
            if (top.length) {
              const xs = top.map((id) => tapX(id, bus)).concat([spineR]);
              segs.push({ k: 'rail', d: 'M' + f(Math.min(...xs)) + ',' + f(railTop) + ' H' + f(Math.max(...xs)) });
              top.forEach((id) => segs.push({ k: 'tap', d: 'M' + f(tapX(id, bus)) + ',' + f(railTop) + ' V' + f(vr[id].t - 1) }));
            }
          }
          if (ris.length && bus === 'c') segs.push({ k: 'spine', d: 'M' + f(spineL) + ',' + f(railTop) + ' V' + f(gapY(ris[ris.length - 1], 'c')) });
          ris.forEach((ri) => {
            const gy = gapY(ri, bus);
            const xsT = byRow[ri].map((id) => tapX(id, bus));
            if (bus === 'c') segs.push({ k: 'rail', d: 'M' + f(spineL) + ',' + f(gy) + ' H' + f(Math.max(...xsT)) });
            else segs.push({ k: 'rail', d: 'M' + f(spineR) + ',' + f(gy) + ' H' + f(Math.min(...xsT)) });
            byRow[ri].forEach((id) => segs.push({ k: 'tap', d: 'M' + f(tapX(id, bus)) + ',' + f(gy) + ' V' + f(vr[id].t - 1) }));
          });
          return segs;
        };

        const renderBus = (segs, cls, prefix, down) => {
          let g = '<g class="' + cls + (down ? ' down' : '') + '">', gpk = '';
          segs.forEach((sg, k) => {
            const spid = prefix + k;
            if (sg.k === 'tap') { g += '<path class="tap" d="' + sg.d + '"/>'; return; }
            g += '<path id="' + spid + '" class="base" d="' + sg.d + '"/><path class="flow" d="' + sg.d + '"/>';
            if (animate && !down) {
              const dur = sg.k === 'feed' ? 3.2 : 2.8;
              gpk += '<circle class="pkt" r="3"><animateMotion dur="' + dur + 's" repeatCount="indefinite" begin="-' + (k * 0.45).toFixed(2) + 's"><mpath href="#' + spid + '"/></animateMotion></circle>';
            }
          });
          return { g: g + '</g>', gpk };
        };

        if (CYAN.length && ra) {
          const aggDown = this._leftBusSwitchId ? this._devStatus(this._leftBusSwitchId).st === 'bad' : false;
          const rc = renderBus(buildBus(CYAN, 'c'), 'aggbus', 'ntc-agg-', aggDown);
          paths += rc.g; pk += rc.gpk;
          lab += '<div class="llabel aggbus' + (aggDown ? ' down' : '') + '" style="left:' + f(ra.cx) + 'px;top:' + f(yLow) + 'px">' + esc((c.bus_labels && c.bus_labels.left) || 'Server trunks') + '</div>';
        }
        if (EDGE.length && rp) {
          const re = renderBus(buildBus(EDGE, 'e'), 'edgebus', 'ntc-edge-', false);
          paths += re.g; pk += re.gpk;
          lab += '<div class="llabel edgebus" style="left:' + f(rp.cx) + 'px;top:' + f(yLow) + 'px">' + esc((c.bus_labels && c.bus_labels.right) || 'Edge & Wi-Fi VLANs') + '</div>';
        }
      }

      svg.innerHTML = paths + pk;
      wlab.innerHTML = lab;
      this._applyBusHover(this._hoverId);
    }

    _applyBusHover(key) {
      const sr = this.shadowRoot;
      sr.querySelectorAll('.hl, .vhl').forEach((el) => el.classList.remove('hl', 'vhl'));
      const aggG = sr.querySelector('g.aggbus'), edgeG = sr.querySelector('g.edgebus');
      if (aggG) aggG.classList.remove('hl');
      if (edgeG) edgeG.classList.remove('hl');
      if (!key) return;
      if (key.startsWith('vlan-')) {
        const vid = parseInt(key.slice(5), 10);
        (this._vlanDevs[vid] || []).forEach((did) => { const el = sr.querySelector('[data-dev="' + window.CSS.escape(did) + '"]'); if (el) el.classList.add('hl'); });
        if (this._cyanVlans.has(vid) && aggG) aggG.classList.add('hl');
        if (this._edgeVlans.has(vid) && edgeG) edgeG.classList.add('hl');
      } else if (this._devVlans[key]) {
        this._devVlans[key].forEach((vid) => { const vel = sr.querySelector('[data-vlan="' + vid + '"]'); if (vel) vel.classList.add('vhl'); });
        const d = this._devMap[key];
        if (d && d.vlan_bus === 'left' && aggG) aggG.classList.add('hl');
        else if (edgeG) edgeG.classList.add('hl');
      }
    }

    _target(e) { return e.target && e.target.closest ? e.target.closest('[data-dev], [data-vlan]') : null; }
    _keyOf(t) { return t.hasAttribute('data-vlan') ? 'vlan-' + t.getAttribute('data-vlan') : t.getAttribute('data-dev'); }

    _onOver(e) {
      const t = this._target(e);
      if (!t || t === this._hoverEl) return;
      this._hoverEl = t;
      const key = this._keyOf(t);
      this._hoverId = key;
      this._applyBusHover(key);
      this._emit(key, false);
      this._fillPop(key);
      const pop = this.shadowRoot.querySelector('.pop');
      if (pop && pop.innerHTML) { pop.classList.add('show'); this._positionPop(t); }
    }
    _onOut(e) {
      if (!this._hoverEl) return;
      if (e.relatedTarget && this._hoverEl.contains(e.relatedTarget)) return;
      this._hoverEl = null; this._hoverId = null;
      this._applyBusHover(null); this._emit(null, false);
      const pop = this.shadowRoot.querySelector('.pop');
      if (pop) pop.classList.remove('show');
    }
    _moreInfoId(key) {
      if (!key) return null;
      if (key === 'rack') return this._config.rack_power_entity;
      if (this._hostMap[key]) return this._hostMap[key].ping_entity;
      const d = this._devMap[key];
      if (!d) return null;
      if (d.ups) return d.ups.status || d.ups.load || d.ups.battery;
      if (d.ping) return d.ping;
      if (d.ent) return d.ent.state || d.ent.cpu || d.ent.uptime;
      return null;
    }
    _onClick(e) {
      const t = this._target(e);
      if (!t) return;
      const key = this._keyOf(t);
      this._emit(key, true);
      const eid = this._moreInfoId(key);
      if (eid && this._st(eid)) this.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId: eid } }));
    }
    _emit(deviceId, click) { window.dispatchEvent(new CustomEvent(XEVENT, { detail: { deviceId, source: CARD_TAG, click: !!click } })); }
    _externalHighlight(e) {
      const d = e.detail || {};
      if (d.source === CARD_TAG || !this._built) return;
      this.shadowRoot.querySelectorAll('.xh').forEach((el) => el.classList.remove('xh'));
      if (!d.deviceId) return;
      const id = String(d.deviceId);
      const sel = id.startsWith('vlan-') ? '[data-vlan="' + id.slice(5).replace(/[^0-9]/g, '') + '"]' : '[data-dev="' + window.CSS.escape(id) + '"]';
      const el = this.shadowRoot.querySelector(sel);
      if (el) el.classList.add('xh');
    }

    _row(k, v, cls = '', mono = false) { return '<div class="r"><span class="k">' + esc(k) + '</span><span class="v ' + cls + (mono ? ' mono' : '') + '">' + esc(v) + '</span></div>'; }
    _bar(label, n, warn) { const w = n == null ? 0 : Math.max(0, Math.min(100, n)); return '<div class="bar"><div class="bl"><span>' + esc(label) + '</span><b>' + (n == null ? '—' : this._fmtNum(n) + '%') + '</b></div><div class="bt"><div class="bf' + (warn ? ' warn' : '') + '" style="width:' + w + '%"></div></div></div>'; }
    _head(ic, acc, name, model, st, stLabel) { return '<div class="ph"><div class="ib" style="--acc:' + esc(acc) + ';width:32px;height:32px">' + icon(ic, 18) + '</div><div style="min-width:0"><div class="pn">' + esc(name) + '</div><div class="pm">' + esc(model) + '</div></div>' + (stLabel ? '<span class="pst ' + st + '">' + esc(stLabel) + '</span>' : '') + '</div>'; }

    _fillPop(key) {
      const pop = this.shadowRoot.querySelector('.pop');
      if (!pop) return;
      let html = '';
      if (key.startsWith('vlan-')) {
        const vid = parseInt(key.slice(5), 10), v = (this._config.vlans || []).find((x) => x.id === vid);
        if (v) {
          html = '<div class="ph"><div class="ib" style="--acc:' + esc(v.color || '#3B82F6') + ';width:32px;height:32px;font-size:11px;font-weight:700;color:' + esc(v.color || '#3B82F6') + '">' + v.id + '</div><div style="min-width:0"><div class="pn">VLAN ' + v.id + ' · ' + esc(v.name) + '</div><div class="pm">' + esc(v.cidr || v.sub || '') + '</div></div>' + (v.posture ? '<span class="pst idle">' + esc(v.posture) + '</span>' : '') + '</div>';
          let rows = '';
          if (v.ssid) rows += this._row('SSID', v.ssid);
          if (v.ssid_clients_entity) { const n = this._num(v.ssid_clients_entity); rows += this._row('Wi-Fi clients', n == null ? '—' : String(Math.round(n))); }
          (v.details || []).forEach(([k, val]) => { rows += this._row(k, val); });
          html += '<div class="rows">' + rows + '</div>';
        }
      } else if (key === 'wifi') {
        let rows = '', tot = 0;
        (this._config.vlans || []).forEach((v) => { if (!v.ssid_clients_entity) return; const n = this._num(v.ssid_clients_entity); if (n != null) tot += Math.round(n); rows += this._row((v.ssid || 'VLAN ' + v.id) + ' · VLAN ' + v.id, n == null ? '—' : String(Math.round(n))); });
        rows += this._row('Total', String(tot));
        html = this._head('wifi', '#22D3EE', 'Wi-Fi Clients', 'Clients per SSID', '', '') + '<div class="rows">' + rows + '</div>';
      } else if (key === 'rack') {
        const w = this._num(this._config.rack_power_entity);
        let rows = this._row('Rack Power', w == null ? '—' : Math.round(w) + ' W');
        (this._config.ups_entities || []).forEach((u) => { const ld = this._num(u.load), bt = this._num(u.battery); rows += this._row(u.name, (ld == null ? '—' : Math.round(ld) + '% load') + ' · ' + (bt == null ? '—' : Math.round(bt) + '% batt')); });
        html = this._head('ups', '#38BDF8', 'Server Rack Power', 'Live rack draw', '', '') + '<div class="rows">' + rows + '</div>';
      } else if (this._hostMap[key]) {
        const h = this._hostMap[key], s = this._devStatus(key), obj = this._st(h.ping_entity);
        html = this._head(h.kind || 'server', '#60A5FA', h.name, h.ip || 'Host', s.st, s.label) + '<div class="rows">' + this._row('IP', h.ip || '—', '', true) + this._row('Ping entity', h.ping_entity || '—', '', true) + this._row('State', obj ? String(obj.state) : 'not configured', s.st === 'bad' ? 'bad' : s.st === 'ok' ? 'ok' : '') + '</div>';
      } else if (this._devMap[key]) {
        const d = this._devMap[key], s = this._devStatus(key);
        if (d.ups) {
          const u = d.ups;
          let rows = this._row('Status', this._val(u.status) || '—', s.st === 'ok' ? 'ok' : s.st);
          if (u.load) { const n = this._num(u.load); rows += this._row('Load', n == null ? '—' : Math.round(n) + '%'); }
          if (u.battery) { const n = this._num(u.battery); rows += this._row('Battery', n == null ? '—' : Math.round(n) + '%'); }
          if (u.runtime) rows += this._row('Runtime', this._fmtDur(this._num(u.runtime)));
          html = this._head('ups', d.accent, d.name, 'UPS Monitor', s.st, s.label) + '<div class="rows">' + rows + '</div><div class="bars">' + this._bar('Load', this._num(u.load), this._num(u.load) > 80) + this._bar('Battery', this._num(u.battery), false) + '</div>';
        } else {
          let rows = '';
          if (d.ip) rows += this._row('IP', d.ip, '', true);
          if (d.vlans && d.vlans.length) rows += this._row('VLANs', d.vlans.join(', '));
          (d.info || []).forEach(([k, v]) => { rows += this._row(k, v); });
          if (d.ent && d.ent.uptime) rows += this._row('Uptime', this._fmtUptime(d.ent.uptime));
          if (d.ent && d.ent.temp) { const t = this._num(d.ent.temp); rows += this._row('Temp', t == null ? '—' : Math.round(t) + ' ' + (this._unit(d.ent.temp) || '°')); }
          html = this._head(d.kind, d.accent, d.name, d.model || '', s.st, s.label) + '<div class="rows">' + rows + '</div>';
          if (d.ent && (d.ent.cpu || d.ent.mem)) html += '<div class="bars">' + this._bar('CPU', this._num(d.ent.cpu), this._num(d.ent.cpu) > 80) + this._bar('Memory', this._num(d.ent.mem), this._num(d.ent.mem) > 90) + '</div>';
        }
      }
      if (pop.innerHTML !== html) pop.innerHTML = html;
    }

    _positionPop(t) {
      const pop = this.shadowRoot.querySelector('.pop'), root = this.shadowRoot.querySelector('.root');
      if (!pop || !root) return;
      const rb = root.getBoundingClientRect(), scale = rb.width && root.offsetWidth ? rb.width / root.offsetWidth : 1;
      const b = t.getBoundingClientRect();
      const a = { l: (b.left - rb.left) / scale, t: (b.top - rb.top) / scale, r: (b.right - rb.left) / scale, b: (b.bottom - rb.top) / scale };
      const pw = pop.offsetWidth, ph = pop.offsetHeight, RW = root.offsetWidth, RH = root.offsetHeight, pad = 8, gap = 10;
      const cx = (a.l + a.r) / 2, cy = (a.t + a.b) / 2;
      const cands = [[cx - pw / 2, a.t - gap - ph], [a.r + gap, cy - ph / 2], [a.l - gap - pw, cy - ph / 2], [cx - pw / 2, a.b + gap]];
      const fits = ([x, y]) => x >= pad && y >= pad && x + pw <= RW - pad && y + ph <= RH - pad;
      let p = cands.find(fits) || [Math.min(Math.max(cx - pw / 2, pad), Math.max(pad, RW - pad - pw)), Math.min(Math.max(a.b + gap, pad), Math.max(pad, RH - pad - ph))];
      pop.style.left = Math.round(p[0]) + 'px';
      pop.style.top = Math.round(p[1]) + 'px';
    }
  }

  // ---------------------------------------------------------------- Visual Card Editor
  const EDITOR_CSS = `
    :host { display: block; font-family: Roboto, system-ui, -apple-system, sans-serif; color: var(--primary-text-color, #e5e7eb); }
    * { box-sizing: border-box; }
    .ed { background: var(--card-background-color, #111827); border-radius: 10px; border: 1px solid var(--divider-color, rgba(148,163,184,.2)); overflow: hidden; }
    .tabs { display: flex; gap: 4px; padding: 8px 10px 0; background: var(--secondary-background-color, #1b2435); border-bottom: 1px solid var(--divider-color, rgba(148,163,184,.2)); overflow-x: auto; }
    .tab { border: none; background: transparent; color: var(--secondary-text-color, #9aa8bd); padding: 8px 14px; font-size: 13px; font-weight: 600; cursor: pointer; border-bottom: 2px solid transparent; border-radius: 6px 6px 0 0; white-space: nowrap; }
    .tab.active { color: #22d3ee; border-bottom-color: #22d3ee; background: rgba(34,211,238,.08); }
    .body { padding: 14px; display: flex; flex-direction: column; gap: 12px; }
    .sec-h { display: flex; align-items: center; justify-content: space-between; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .7px; color: #22d3ee; margin-top: 4px; }
    .grid2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    .grid3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
    .fld { display: flex; flex-direction: column; gap: 4px; }
    .fld label { font-size: 11px; font-weight: 600; color: var(--secondary-text-color, #9aa8bd); }
    .fld input, .fld select { width: 100%; padding: 7px 9px; border-radius: 6px; border: 1px solid var(--divider-color, rgba(148,163,184,.25)); background: var(--secondary-background-color, #1b2435); color: var(--primary-text-color, #e5e7eb); font-size: 13px; }
    .fld input[type="color"] { padding: 2px 4px; height: 34px; }
    .item { background: var(--secondary-background-color, rgba(27,36,53,.75)); border: 1px solid var(--divider-color, rgba(148,163,184,.18)); border-radius: 8px; padding: 10px; display: flex; flex-direction: column; gap: 8px; }
    .item-h { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .item-t { font-size: 13px; font-weight: 700; }
    .btns { display: flex; gap: 4px; }
    .btn { border: 1px solid rgba(148,163,184,.25); background: rgba(30,41,59,.9); color: #e5e7eb; border-radius: 6px; padding: 4px 8px; font-size: 11px; font-weight: 600; cursor: pointer; }
    .btn:hover { border-color: #22d3ee; color: #22d3ee; }
    .btn.add { background: rgba(34,211,238,.14); border-color: rgba(34,211,238,.45); color: #22d3ee; padding: 5px 10px; }
    .btn.del { color: #f87171; border-color: rgba(248,113,113,.35); }
    .chk { display: flex; align-items: center; gap: 8px; font-size: 13px; padding-top: 18px; }
    .picker-slot { min-height: 36px; }
    @media (max-width: 600px) { .grid2, .grid3 { grid-template-columns: 1fr; } }
  `;

  class NetworkTopologyCardEditor extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this._tab = 'general';
      this._config = createDefaultConfig();
    }

    setConfig(config) {
      this._config = mergeConfig(config);
      this._render();
    }

    set hass(hass) {
      this._hass = hass;
      if (!this.shadowRoot.innerHTML) this._render();
      else this._syncPickers();
    }
    get hass() { return this._hass; }

    _fire() {
      this.dispatchEvent(new CustomEvent('config-changed', {
        detail: { config: deepClone(this._config) },
        bubbles: true,
        composed: true,
      }));
    }

    _mountPicker(slot, value, domains, onChange) {
      slot.innerHTML = '';
      if (customElements.get('ha-entity-picker')) {
        const p = document.createElement('ha-entity-picker');
        p.hass = this._hass;
        p.value = value || '';
        if (domains && domains.length) p.includeDomains = domains;
        p.allowCustomEntity = true;
        p.addEventListener('value-changed', (e) => onChange(e.detail.value || ''));
        slot.appendChild(p);
      } else {
        const listId = 'dl-' + (domains ? domains.join('-') : 'all');
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.value = value || '';
        inp.placeholder = domains && domains.length ? domains[0] + '.entity_id' : 'sensor.entity_id';
        inp.setAttribute('list', listId);
        inp.addEventListener('change', () => onChange(inp.value.trim()));
        slot.appendChild(inp);
      }
    }

    _syncPickers() {
      if (!this._hass) return;
      this.shadowRoot.querySelectorAll('ha-entity-picker').forEach((p) => { p.hass = this._hass; });
      const dlWrap = this.shadowRoot.querySelector('#datalists');
      if (dlWrap && this._hass.states) {
        const ids = Object.keys(this._hass.states).sort();
        const mk = (id, doms) => '<datalist id="' + id + '">' + ids.filter((e) => !doms || doms.includes(e.split('.')[0])).map((e) => '<option value="' + esc(e) + '"></option>').join('') + '</datalist>';
        dlWrap.innerHTML = mk('dl-all', null) + mk('dl-sensor', ['sensor']) + mk('dl-binary_sensor', ['binary_sensor']) + mk('dl-sensor-binary_sensor', ['sensor', 'binary_sensor']);
      }
    }

    _move(arr, idx, dir) {
      const n = idx + dir;
      if (n < 0 || n >= arr.length) return;
      const tmp = arr[idx]; arr[idx] = arr[n]; arr[n] = tmp;
      this._fire(); this._render();
    }

    _render() {
      const c = this._config;
      const tabs = [
        ['general', 'General'],
        ['fabric', 'Switches & APs'],
        ['vlans', 'VLANs'],
        ['telemetry', 'Ping & UPS'],
      ];
      let body = '';

      if (this._tab === 'general') {
        body = '<div class="sec-h"><span>Card Settings</span></div>' +
          '<div class="grid2">' +
            '<div class="fld"><label>Title</label><input data-path="title" value="' + esc(c.title) + '"/></div>' +
            '<div class="fld"><label>Subtitle</label><input data-path="subtitle" value="' + esc(c.subtitle) + '"/></div>' +
            '<div class="fld"><label>Theme</label><select data-path="theme"><option value="dark"' + (c.theme === 'dark' ? ' selected' : '') + '>Dark</option><option value="light"' + (c.theme === 'light' ? ' selected' : '') + '>Light</option><option value="auto"' + (c.theme === 'auto' ? ' selected' : '') + '>Auto</option></select></div>' +
            '<div class="fld"><label>Desktop VLAN Columns</label><input type="number" min="1" max="6" data-num="1" data-path="vlan_columns" value="' + esc(c.vlan_columns) + '"/></div>' +
            '<div class="fld"><label>Left Bus Label</label><input data-path="bus_labels.left" value="' + esc(c.bus_labels.left) + '"/></div>' +
            '<div class="fld"><label>Right Bus Label</label><input data-path="bus_labels.right" value="' + esc(c.bus_labels.right) + '"/></div>' +
          '</div>' +
          '<label class="chk"><input type="checkbox" data-bool="1" data-path="animate"' + (c.animate !== false ? ' checked' : '') + '/> Enable packet & bus animations</label>' +
          '<div class="sec-h"><span>WAN, Gateway & Core Switch</span></div>' +
          '<div class="item"><div class="grid3">' +
            '<div class="fld"><label>WAN Name</label><input data-path="wan.name" value="' + esc(c.wan.name) + '"/></div>' +
            '<div class="fld"><label>WAN Subtitle</label><input data-path="wan.subtitle" value="' + esc(c.wan.subtitle) + '"/></div>' +
            '<div class="fld"><label>WAN Ping Entity</label><div class="picker-slot" data-pick="wan.ping_entity" data-dom="binary_sensor"></div></div>' +
          '</div></div>' +
          '<div class="item"><div class="grid3">' +
            '<div class="fld"><label>Gateway Name</label><input data-path="gateway.name" value="' + esc(c.gateway.name) + '"/></div>' +
            '<div class="fld"><label>Gateway IP</label><input data-path="gateway.ip" value="' + esc(c.gateway.ip) + '"/></div>' +
            '<div class="fld"><label>Gateway Ping Entity</label><div class="picker-slot" data-pick="gateway.ping_entity" data-dom="binary_sensor"></div></div>' +
          '</div></div>' +
          '<div class="item"><div class="grid3">' +
            '<div class="fld"><label>Core Switch Name</label><input data-path="core.name" value="' + esc(c.core.name) + '"/></div>' +
            '<div class="fld"><label>Core Switch IP</label><input data-path="core.ip" value="' + esc(c.core.ip) + '"/></div>' +
            '<div class="fld"><label>Core CPU Entity</label><div class="picker-slot" data-pick="core.entities.cpu" data-dom="sensor"></div></div>' +
            '<div class="fld"><label>Core Memory Entity</label><div class="picker-slot" data-pick="core.entities.mem" data-dom="sensor"></div></div>' +
            '<div class="fld"><label>Core Temp Entity</label><div class="picker-slot" data-pick="core.entities.temp" data-dom="sensor"></div></div>' +
            '<div class="fld"><label>Core Uptime Entity</label><div class="picker-slot" data-pick="core.entities.uptime" data-dom="sensor"></div></div>' +
          '</div></div>';
      } else if (this._tab === 'fabric') {
        body = '<div class="sec-h"><span>Downstream Switches (' + c.switches.length + ')</span><button class="btn add" data-add="switch">+ Add Switch</button></div>' +
          c.switches.map((s, i) => '<div class="item">' +
            '<div class="item-h"><span class="item-t">' + esc(s.name || s.id) + '</span><div class="btns">' +
              '<button class="btn" data-mv="switches:' + i + ':-1">▲</button><button class="btn" data-mv="switches:' + i + ':1">▼</button>' +
              '<button class="btn del" data-del="switches:' + i + '">Remove</button></div></div>' +
            '<div class="grid3">' +
              '<div class="fld"><label>ID</label><input data-path="switches.' + i + '.id" value="' + esc(s.id) + '"/></div>' +
              '<div class="fld"><label>Name</label><input data-path="switches.' + i + '.name" value="' + esc(s.name) + '"/></div>' +
              '<div class="fld"><label>IP</label><input data-path="switches.' + i + '.ip" value="' + esc(s.ip || '') + '"/></div>' +
              '<div class="fld"><label>Uplink From (ID)</label><input data-path="switches.' + i + '.uplink_from" value="' + esc(s.uplink_from || 'core') + '"/></div>' +
              '<div class="fld"><label>VLAN Bus</label><select data-path="switches.' + i + '.vlan_bus"><option value="left"' + (s.vlan_bus === 'left' ? ' selected' : '') + '>Left (Server)</option><option value="right"' + (s.vlan_bus === 'right' ? ' selected' : '') + '>Right (Edge)</option><option value="none"' + (s.vlan_bus === 'none' ? ' selected' : '') + '>None</option></select></div>' +
              '<div class="fld"><label>VLANs (comma IDs)</label><input data-csv="1" data-path="switches.' + i + '.vlans" value="' + esc((s.vlans || []).join(', ')) + '"/></div>' +
              '<div class="fld"><label>CPU Entity</label><div class="picker-slot" data-pick="switches.' + i + '.entities.cpu" data-dom="sensor"></div></div>' +
              '<div class="fld"><label>Memory Entity</label><div class="picker-slot" data-pick="switches.' + i + '.entities.mem" data-dom="sensor"></div></div>' +
              '<div class="fld"><label>Ping / State Entity</label><div class="picker-slot" data-pick="switches.' + i + '.entities.ping" data-dom="sensor,binary_sensor"></div></div>' +
            '</div></div>').join('') +
          '<div class="sec-h"><span>Wi-Fi Access Points (' + c.aps.length + ')</span><button class="btn add" data-add="ap">+ Add AP</button></div>' +
          c.aps.map((a, i) => '<div class="item">' +
            '<div class="item-h"><span class="item-t">' + esc(a.name || a.id) + '</span><div class="btns">' +
              '<button class="btn" data-mv="aps:' + i + ':-1">▲</button><button class="btn" data-mv="aps:' + i + ':1">▼</button>' +
              '<button class="btn del" data-del="aps:' + i + '">Remove</button></div></div>' +
            '<div class="grid3">' +
              '<div class="fld"><label>Name</label><input data-path="aps.' + i + '.name" value="' + esc(a.name) + '"/></div>' +
              '<div class="fld"><label>Model</label><input data-path="aps.' + i + '.model" value="' + esc(a.model || '') + '"/></div>' +
              '<div class="fld"><label>IP</label><input data-path="aps.' + i + '.ip" value="' + esc(a.ip || '') + '"/></div>' +
              '<div class="fld"><label>VLANs (comma IDs)</label><input data-csv="1" data-path="aps.' + i + '.vlans" value="' + esc((a.vlans || []).join(', ')) + '"/></div>' +
              '<div class="fld"><label>CPU Entity</label><div class="picker-slot" data-pick="aps.' + i + '.entities.cpu" data-dom="sensor"></div></div>' +
              '<div class="fld"><label>State Entity</label><div class="picker-slot" data-pick="aps.' + i + '.entities.state" data-dom="sensor"></div></div>' +
            '</div></div>').join('');
      } else if (this._tab === 'vlans') {
        body = '<div class="sec-h"><span>VLAN Segmentation (' + c.vlans.length + ')</span><button class="btn add" data-add="vlan">+ Add VLAN</button></div>' +
          c.vlans.map((v, i) => '<div class="item">' +
            '<div class="item-h"><span class="item-t">VLAN ' + v.id + ' · ' + esc(v.name) + '</span><div class="btns">' +
              '<button class="btn" data-mv="vlans:' + i + ':-1">▲</button><button class="btn" data-mv="vlans:' + i + ':1">▼</button>' +
              '<button class="btn del" data-del="vlans:' + i + '">Remove</button></div></div>' +
            '<div class="grid3">' +
              '<div class="fld"><label>VLAN ID</label><input type="number" data-num="1" data-path="vlans.' + i + '.id" value="' + esc(v.id) + '"/></div>' +
              '<div class="fld"><label>Name</label><input data-path="vlans.' + i + '.name" value="' + esc(v.name) + '"/></div>' +
              '<div class="fld"><label>CIDR Subnet</label><input data-path="vlans.' + i + '.cidr" value="' + esc(v.cidr || v.sub || '') + '"/></div>' +
              '<div class="fld"><label>Color</label><input type="color" data-path="vlans.' + i + '.color" value="' + esc(v.color || '#3B82F6') + '"/></div>' +
              '<div class="fld"><label>SSID (optional)</label><input data-path="vlans.' + i + '.ssid" value="' + esc(v.ssid || '') + '"/></div>' +
              '<div class="fld"><label>SSID Clients Entity</label><div class="picker-slot" data-pick="vlans.' + i + '.ssid_clients_entity" data-dom="sensor"></div></div>' +
            '</div></div>').join('');
      } else if (this._tab === 'telemetry') {
        body = '<div class="sec-h"><span>Rack Power Sensor</span></div>' +
          '<div class="item"><div class="fld"><label>Whole-Rack Power Entity (Watts)</label><div class="picker-slot" data-pick="rack_power_entity" data-dom="sensor"></div></div></div>' +
          '<div class="sec-h"><span>UPS Monitors (' + c.ups_entities.length + ')</span><button class="btn add" data-add="ups">+ Add UPS</button></div>' +
          c.ups_entities.map((u, i) => '<div class="item">' +
            '<div class="item-h"><span class="item-t">' + esc(u.name || u.id) + '</span><div class="btns">' +
              '<button class="btn del" data-del="ups_entities:' + i + '">Remove</button></div></div>' +
            '<div class="grid3">' +
              '<div class="fld"><label>Name</label><input data-path="ups_entities.' + i + '.name" value="' + esc(u.name) + '"/></div>' +
              '<div class="fld"><label>Status Entity</label><div class="picker-slot" data-pick="ups_entities.' + i + '.status" data-dom="sensor"></div></div>' +
              '<div class="fld"><label>Load (%) Entity</label><div class="picker-slot" data-pick="ups_entities.' + i + '.load" data-dom="sensor"></div></div>' +
              '<div class="fld"><label>Battery (%) Entity</label><div class="picker-slot" data-pick="ups_entities.' + i + '.battery" data-dom="sensor"></div></div>' +
              '<div class="fld"><label>Runtime (s) Entity</label><div class="picker-slot" data-pick="ups_entities.' + i + '.runtime" data-dom="sensor"></div></div>' +
              '<div class="fld"><label>Power (W) Entity</label><div class="picker-slot" data-pick="ups_entities.' + i + '.power" data-dom="sensor"></div></div>' +
            '</div></div>').join('') +
          '<div class="sec-h"><span>Monitored Ping Hosts (' + c.hosts.length + ')</span><button class="btn add" data-add="host">+ Add Host</button></div>' +
          c.hosts.map((h, i) => '<div class="item">' +
            '<div class="item-h"><span class="item-t">' + esc(h.name || h.id) + '</span><div class="btns">' +
              '<button class="btn" data-mv="hosts:' + i + ':-1">▲</button><button class="btn" data-mv="hosts:' + i + ':1">▼</button>' +
              '<button class="btn del" data-del="hosts:' + i + '">Remove</button></div></div>' +
            '<div class="grid3">' +
              '<div class="fld"><label>Name</label><input data-path="hosts.' + i + '.name" value="' + esc(h.name) + '"/></div>' +
              '<div class="fld"><label>IP</label><input data-path="hosts.' + i + '.ip" value="' + esc(h.ip || '') + '"/></div>' +
              '<div class="fld"><label>Ping Binary Sensor</label><div class="picker-slot" data-pick="hosts.' + i + '.ping_entity" data-dom="binary_sensor"></div></div>' +
            '</div></div>').join('');
      }

      this.shadowRoot.innerHTML = '<style>' + EDITOR_CSS + '</style><div id="datalists"></div>' +
        '<div class="ed">' +
          '<div class="tabs">' + tabs.map(([k, l]) => '<button class="tab' + (this._tab === k ? ' active' : '') + '" data-tab="' + k + '">' + l + '</button>').join('') + '</div>' +
          '<div class="body">' + body + '</div>' +
        '</div>';

      // Wire tab clicks
      this.shadowRoot.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { this._tab = b.getAttribute('data-tab'); this._render(); }));

      // Wire inputs
      const setByPath = (path, val) => {
        const parts = path.split('.');
        let obj = this._config;
        for (let i = 0; i < parts.length - 1; i++) {
          const p = parts[i];
          if (obj[p] == null) obj[p] = {};
          obj = obj[p];
        }
        obj[parts[parts.length - 1]] = val;
        this._fire();
      };
      const getByPath = (path) => path.split('.').reduce((o, p) => (o && o[p] !== undefined ? o[p] : ''), this._config);

      this.shadowRoot.querySelectorAll('[data-path]').forEach((el) => {
        el.addEventListener('change', () => {
          const path = el.getAttribute('data-path');
          if (el.getAttribute('data-bool')) setByPath(path, !!el.checked);
          else if (el.getAttribute('data-num')) setByPath(path, Number(el.value));
          else if (el.getAttribute('data-csv')) setByPath(path, el.value.split(',').map((x) => parseInt(x.trim(), 10)).filter((n) => !Number.isNaN(n)));
          else setByPath(path, el.value);
        });
      });

      // Wire entity pickers
      this.shadowRoot.querySelectorAll('[data-pick]').forEach((slot) => {
        const path = slot.getAttribute('data-pick');
        const doms = (slot.getAttribute('data-dom') || '').split(',').filter(Boolean);
        this._mountPicker(slot, getByPath(path), doms, (v) => setByPath(path, v));
      });

      // Wire add / remove / reorder
      this.shadowRoot.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => {
        const kind = b.getAttribute('data-add');
        if (kind === 'switch') this._config.switches.push({ id: 'sw-' + (this._config.switches.length + 1), name: 'New Switch', model: 'Managed Switch', ip: '192.168.10.20', uplink_from: 'core', vlan_bus: 'right', vlans: [60], entities: {} });
        else if (kind === 'ap') this._config.aps.push({ id: 'ap-' + (this._config.aps.length + 1), name: 'AP-New', model: 'Wi-Fi AP', ip: '192.168.10.30', vlans: [60, 80, 110], entities: {} });
        else if (kind === 'vlan') this._config.vlans.push({ id: 130 + this._config.vlans.length * 10, name: 'NEW', color: '#38BDF8', cidr: '192.168.130.0/24', posture: 'Custom', lines: [] });
        else if (kind === 'ups') this._config.ups_entities.push({ id: 'ups-' + (this._config.ups_entities.length + 1), name: 'UPS-' + (this._config.ups_entities.length + 1) });
        else if (kind === 'host') this._config.hosts.push({ id: 'host-' + (this._config.hosts.length + 1), name: 'Host-' + (this._config.hosts.length + 1), ip: '192.168.20.50', kind: 'server', ping_entity: '' });
        this._fire(); this._render();
      }));
      this.shadowRoot.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
        const [arrName, idx] = b.getAttribute('data-del').split(':');
        this._config[arrName].splice(Number(idx), 1);
        this._fire(); this._render();
      }));
      this.shadowRoot.querySelectorAll('[data-mv]').forEach((b) => b.addEventListener('click', () => {
        const [arrName, idx, dir] = b.getAttribute('data-mv').split(':');
        this._move(this._config[arrName], Number(idx), Number(dir));
      }));

      this._syncPickers();
    }
  }

  if (!customElements.get(CARD_TAG)) customElements.define(CARD_TAG, NetworkTopologyCard);
  if (!customElements.get(EDITOR_TAG)) customElements.define(EDITOR_TAG, NetworkTopologyCardEditor);
  window.customCards = window.customCards || [];
  if (!window.customCards.some((c) => c.type === CARD_TAG)) {
    window.customCards.push({
      type: CARD_TAG,
      name: 'Network Topology Card',
      description: 'Animated modern network topology with dual-bus VLAN routing, live telemetry & visual editor',
      preview: true,
    });
  }
  console.info('%c NETWORK-TOPOLOGY-CARD %c v' + VERSION + ' (Community) ', 'background:#0e7490;color:#fff;border-radius:3px 0 0 3px', 'background:#1f2937;color:#fff;border-radius:0 3px 3px 0');
})();


/*
 * server-rack-card — Interactive Server Rack Elevation Card for Home Assistant (Community Edition)
 * Zero-dependency Web Component with YAML config, realistic CSS hardware faceplates,
 * live Power / UPS / Switch / Ping telemetry, cross-card topology sync, and built-in Visual Card Editor.
 * License: MIT
 */
(() => {
  'use strict';
  const VERSION = '2.0.0';
  const CARD_TAG = 'server-rack-card';
  const EDITOR_TAG = 'server-rack-card-editor';
  const XEVENT = 'homelab-infra-highlight';
  const BAD = ['unavailable', 'unknown', 'none', ''];

  const uLabel = (n) => String(n).padStart(2, '0');
  const uRange = (u) => (u.top === u.bot ? 'U' + uLabel(u.top) : 'U' + uLabel(u.top) + '–U' + uLabel(u.bot));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------------------------------------------------------------- default stub config (100% generic)
  function createDefaultConfig() {
    return {
      title: 'Homelab Server Rack · 24U',
      subtitle: 'Live switch, UPS, power & ping telemetry',
      rack_u: 24,
      theme: 'dark',
      animate: true,
      show_labels: true,
      power: {
        label: 'Whole-Rack Power',
        watts_entity: 'sensor.rack_power',
        daily_kwh_entity: 'sensor.rack_energy_daily',
        monthly_kwh_entity: 'sensor.rack_energy_monthly',
      },
      ups: [
        {
          id: 'ups-main',
          name: 'UPS-Main (1500VA)',
          model: 'Rackmount 2U Online UPS',
          entities: {
            status: 'sensor.ups_main_status',
            load: 'sensor.ups_main_load',
            battery: 'sensor.ups_main_battery_charge',
            runtime: 'sensor.ups_main_battery_runtime',
            power: 'sensor.ups_main_power',
          },
        },
        {
          id: 'ups-net',
          name: 'UPS-Network (700VA)',
          model: '1U Network Backup UPS',
          entities: {
            status: 'sensor.ups_net_status',
            load: 'sensor.ups_net_load',
            battery: 'sensor.ups_net_battery_charge',
            runtime: 'sensor.ups_net_battery_runtime',
          },
        },
      ],
      switches: [
        {
          id: 'core',
          name: 'Core-Switch',
          u_label: 'U21',
          entities: {
            state: 'sensor.core_switch_state',
            cpu: 'sensor.core_switch_cpu_utilization',
            mem: 'sensor.core_switch_memory_utilization',
            temp: 'sensor.core_switch_temperature',
            uptime: 'sensor.core_switch_uptime',
          },
        },
        {
          id: 'agg',
          name: 'Agg-Switch',
          u_label: 'U20',
          entities: {
            state: 'sensor.agg_switch_state',
            cpu: 'sensor.agg_switch_cpu_utilization',
            mem: 'sensor.agg_switch_memory_utilization',
            temp: 'sensor.agg_switch_temperature',
            uptime: 'sensor.agg_switch_uptime',
          },
        },
        {
          id: 'edge1',
          name: 'Edge-Switch1',
          u_label: 'U18',
          entities: {
            state: 'sensor.edge_switch1_state',
            cpu: 'sensor.edge_switch1_cpu_utilization',
            mem: 'sensor.edge_switch1_memory_utilization',
            temp: 'sensor.edge_switch1_temperature',
            uptime: 'sensor.edge_switch1_uptime',
          },
        },
      ],
      units: [
        { top: 24, bot: 23, kind: 'router', label: 'Gateway Router', devs: [{ id: 'gateway', name: 'Gateway Router', sub: 'OPNsense Firewall · 10G SFP+', model: '1U/2U Firewall Appliance', ip: '192.168.10.1', vlan: 'VLAN 10', role: 'Firewall & Inter-VLAN Router', ping_entity: 'binary_sensor.ping_gateway' }] },
        { top: 22, bot: 22, kind: 'cable-mgmt', label: 'Brush Panel', devs: [] },
        { top: 21, bot: 21, kind: 'switch-8', label: 'Core-Switch', devs: [{ id: 'core', name: 'Core-Switch', sub: '8-Port 10G SFP+ Aggregation', model: '10G Core Switch', ip: '192.168.10.2', vlan: 'VLAN 10', role: 'Core Switch', sw_id: 'core' }] },
        { top: 20, bot: 20, kind: 'switch-24', label: 'Agg-Switch', devs: [{ id: 'agg', name: 'Agg-Switch', sub: '24-Port 2.5G + 10G Uplinks', model: '24-Port Managed Switch', ip: '192.168.10.3', vlan: 'VLAN 10', role: 'Server Aggregation', sw_id: 'agg', etherlighting: false }] },
        { top: 19, bot: 19, kind: 'cable-mgmt', label: 'Patch Panel', devs: [] },
        { top: 18, bot: 18, kind: 'switch-16', label: 'Edge-Switch1', devs: [{ id: 'edge1', name: 'Edge-Switch1', sub: '16-Port PoE+ Switch', model: '16-Port PoE+ Switch', ip: '192.168.10.4', vlan: 'VLAN 10', role: 'PoE Cameras & APs', sw_id: 'edge1', etherlighting: true }] },
        { top: 17, bot: 16, kind: 'nas', label: 'NAS-01', devs: [{ id: 'nas-01', name: 'NAS-01', sub: '7-Bay Storage Array · 10G', model: '2U Network Storage', ip: '192.168.50.15', vlan: 'VLAN 50', role: 'Primary SMB / NFS Storage', ping_entity: 'binary_sensor.ping_nas_01' }] },
        { top: 15, bot: 15, kind: 'nvr', label: 'NVR-01', devs: [{ id: 'nvr-01', name: 'NVR-01', sub: '4-Bay Camera Recorder', model: '1U Network Video Recorder', ip: '192.168.90.10', vlan: 'VLAN 90', role: 'Local Camera Storage', ping_entity: 'binary_sensor.ping_nvr_01' }] },
        { top: 14, bot: 13, kind: 'server-2u', label: 'PVE-01', devs: [{ id: 'pve-01', name: 'PVE-01', sub: 'Proxmox VE Primary Node', model: '2U Virtualization Host', ip: '192.168.10.20', vlan: 'VLAN 10', role: 'VMs & Home Assistant', ping_entity: 'binary_sensor.ping_pve_01' }] },
        { top: 12, bot: 11, kind: 'server-2u', label: 'PVE-02', devs: [{ id: 'pve-02', name: 'PVE-02', sub: 'Proxmox VE Secondary Node', model: '2U Virtualization Host', ip: '192.168.10.21', vlan: 'VLAN 10', role: 'HA Cluster Node', ping_entity: 'binary_sensor.ping_pve_02' }] },
        { top: 10, bot: 10, kind: 'server-1u', label: 'PBS-01', devs: [{ id: 'pbs-01', name: 'PBS-01', sub: 'Proxmox Backup Server', model: '1U Backup Appliance', ip: '192.168.50.16', vlan: 'VLAN 50', role: 'Automated Backups', ping_entity: 'binary_sensor.ping_pbs_01' }] },
        { top: 9, bot: 8, kind: 'shelf', label: 'Mini-PC Shelf', devs: [{ id: 'ha-01', name: 'Home-Assistant', sub: 'Dedicated Mini-PC', model: 'Mini-PC Node', ip: '192.168.20.10', vlan: 'VLAN 20', role: 'Home Automation Hub', ping_entity: 'binary_sensor.ping_ha' }] },
        { top: 7, bot: 7, kind: 'open', label: 'Open 1U', devs: [] },
        { top: 6, bot: 6, kind: 'pdu', label: 'Main PDU', devs: [] },
        { top: 5, bot: 5, kind: 'ups-1u', label: 'UPS-Network', devs: [{ id: 'ups-net', name: 'UPS-Network', sub: '700VA Network UPS', model: '1U Rack UPS', role: 'Switches & Router Backup', ups_id: 'ups-net' }] },
        { top: 4, bot: 3, kind: 'ups-2u', label: 'UPS-Main', devs: [{ id: 'ups-main', name: 'UPS-Main', sub: '1500VA Online UPS', model: '2U Smart UPS', role: 'Servers & NAS Backup', ups_id: 'ups-main' }] },
        { top: 2, bot: 1, kind: 'battery-2u', label: 'Ext Battery Pack', devs: [] },
      ],
    };
  }

  function deepClone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function mergeConfig(userCfg) {
    const def = createDefaultConfig();
    if (!userCfg || typeof userCfg !== 'object') return def;
    const c = deepClone(def);
    if (userCfg.title != null) c.title = userCfg.title;
    if (userCfg.subtitle != null) c.subtitle = userCfg.subtitle;
    if (userCfg.rack_u != null) c.rack_u = Math.max(4, Math.min(48, Number(userCfg.rack_u) || 24));
    if (userCfg.theme != null) c.theme = userCfg.theme;
    if (userCfg.animate != null) c.animate = userCfg.animate;
    if (userCfg.show_labels != null) c.show_labels = userCfg.show_labels;
    if (userCfg.power) c.power = Object.assign({}, c.power, userCfg.power);
    if (Array.isArray(userCfg.ups)) c.ups = deepClone(userCfg.ups);
    if (Array.isArray(userCfg.switches)) c.switches = deepClone(userCfg.switches);
    if (Array.isArray(userCfg.units)) c.units = deepClone(userCfg.units);
    return c;
  }

  const CSS = `
  :host { display: block; --bg: #111827; --surface: #1b2435; --surface2: #243047; --border: rgba(148,163,184,.18);
    --text: #e5e7eb; --sub: #9aa8bd; --muted: #6b7a90; --cyan: #22d3ee; --ok: #34d399; --warn: #fbbf24; --bad: #f87171;
    --u: 30px; font-family: Roboto, "Noto Sans", system-ui, -apple-system, "Segoe UI", sans-serif; color: var(--text);
    -webkit-font-smoothing: antialiased; }
  :host([data-theme="light"]) { --bg: #ffffff; --surface: #f8fafc; --surface2: #eef2f7; --border: rgba(15,23,42,.12);
    --text: #0f172a; --sub: #475569; --muted: #64748b; --cyan: #0891b2; --ok: #059669; --warn: #d97706; --bad: #dc2626; }
  * { box-sizing: border-box; }
  .root { position: relative; background: var(--bg);
    border-radius: var(--ha-card-border-radius, 12px); border: 1px solid var(--border); overflow: hidden; }

  /* header */
  .hdr { display: flex; align-items: center; gap: 14px; padding: 14px 18px 12px; border-bottom: 1px solid var(--border); flex-wrap: wrap; row-gap: 10px; }
  .hdr .tt { flex: 1 1 auto; }
  .hdr .hic { width: 38px; height: 38px; border-radius: 10px; display: grid; place-items: center; flex: none;
    background: linear-gradient(160deg, #1f2a3d, #141c2b); border: 1px solid rgba(34,211,238,.35); color: var(--cyan); }
  .hdr .tt { min-width: min-content; }
  .hdr h2 { color: var(--text); }
  .hdr h2 { margin: 0; font-size: 18px; font-weight: 600; letter-spacing: .2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .hdr .hs { margin-top: 2px; font-size: 12px; color: var(--sub); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .hdr .sp { flex: 1; }
  .chips { display: flex; gap: 8px; align-items: center; flex: none; }
  .chip { display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 11px; border-radius: 999px; font-size: 12px;
    background: var(--surface); border: 1px solid var(--border); color: var(--sub); white-space: nowrap; }
  .chip b { color: var(--text); font-weight: 600; font-variant-numeric: tabular-nums; }
  .chip .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--ok); box-shadow: 0 0 6px var(--ok); }
  .chip.warn .dot { background: var(--warn); box-shadow: 0 0 6px var(--warn); }
  .chip.bad .dot { background: var(--bad); box-shadow: 0 0 6px var(--bad); }
  .pw { position: relative; display: inline-flex; align-items: center; gap: 8px; height: 38px; padding: 0 14px 0 12px; border-radius: 12px; cursor: pointer;
    background: linear-gradient(135deg, rgba(34,211,238,.16), rgba(59,130,246,.10)); border: 1px solid rgba(34,211,238,.45); overflow: hidden; }
  .pw .bolt { color: #fde047; display: grid; place-items: center; }
  .pw .val { font-size: 20px; font-weight: 700; color: #f8fafc; font-variant-numeric: tabular-nums; letter-spacing: .3px; }
  :host([data-theme="light"]) .pw .val { color: #0f172a; }
  .pw .lbl { font-size: 10px; color: var(--sub); text-transform: uppercase; letter-spacing: .8px; line-height: 1.1; }
  .pw .sweep { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(100deg, transparent 30%, rgba(34,211,238,.28) 50%, transparent 70%);
    transform: translateX(-100%); animation: sweep 3.2s ease-in-out infinite; }
  @keyframes sweep { 0% { transform: translateX(-100%);} 60%,100% { transform: translateX(100%);} }
  .pw.hl, .pw.xh { box-shadow: 0 0 0 2px var(--cyan), 0 0 14px rgba(34,211,238,.5); }

  /* body */
  .body { display: grid; grid-template-columns: minmax(0, 1fr) clamp(252px, 31%, 300px); gap: 18px; padding: 16px 18px 18px; align-items: start; }
  .body.narrow { grid-template-columns: minmax(0, 1fr) clamp(235px, 34%, 260px); gap: 14px; padding: 14px 14px 16px; }
  .body.stack { grid-template-columns: minmax(0, 1fr); }
  /* compact side panel when the card is mid-width (keeps the Switches table from clipping) */
  .body.narrow .side .panel { padding: 10px 8px 10px; }
  .body.narrow table.sw { font-size: 10.5px; }
  .body.narrow table.sw th, .body.narrow table.sw td { padding-left: 3px; }
  .body.narrow table.sw th:first-child, .body.narrow table.sw td:first-child { padding-left: 2px; }
  .body.narrow table.sw td.nm { gap: 4px; }
  .body.narrow .ur { padding: 7px 6px; }
  .body.narrow .ur .un { font-size: 12px; }
  .body.narrow .ur .un small { font-size: 10px; }

  /* rack */
  .rackwrap { display: flex; justify-content: center; }
  .rack { position: relative; width: 100%; max-width: 720px; padding: 10px 0 0; }
  .frame { position: relative; display: grid; grid-template-columns: 30px minmax(0, 1fr) 30px;
    background: linear-gradient(90deg, #05070b, #0b0e14 8%, #0b0e14 92%, #05070b); border: 1px solid #1f2633; border-radius: 6px 6px 0 0;
    box-shadow: inset 0 0 0 1px #000, 0 10px 30px rgba(0,0,0,.45); padding: 6px 4px 6px; }
  .rail { position: relative; display: grid; grid-template-rows: repeat(var(--rack-u, 24), var(--u)); }
  .rail .rn { display: flex; align-items: center; justify-content: center; font-size: 10px; color: #8b95a7; font-variant-numeric: tabular-nums;
    font-family: "Roboto Mono", ui-monospace, Menlo, monospace; position: relative; }
  .rail .rn::before, .rail .rn::after { content: ''; position: absolute; left: 50%; width: 5px; height: 5px; margin-left: -2.5px; border-radius: 1px;
    background: #1a202b; box-shadow: inset 0 0 0 1px #2b3444; }
  .rail .rn::before { top: 1px; } .rail .rn::after { bottom: 1px; }
  .rail.r .rn { }
  .bays { position: relative; display: grid; grid-template-rows: repeat(var(--rack-u, 24), var(--u)); grid-template-columns: minmax(0, 1fr);
    background: #04060a; box-shadow: inset 0 0 18px rgba(0,0,0,.9); }
  .base { height: 16px; margin: 0 0; background: linear-gradient(#11151c, #07090d); border: 1px solid #1f2633; border-top: 0; border-radius: 0 0 6px 6px; position: relative; }
  .feet { display: flex; justify-content: space-between; padding: 0 26px; }
  .feet i { width: 14px; height: 12px; border-radius: 0 0 6px 6px; background: linear-gradient(#2a3140, #0d1016); display: block; }

  /* power rail glow on the left inner edge */
  .prail { position: absolute; top: 6px; bottom: 6px; left: 35px; width: 3px; border-radius: 2px; pointer-events: none; z-index: 4;
    background: linear-gradient(180deg, rgba(34,211,238,.05), rgba(34,211,238,.35), rgba(34,211,238,.05)); overflow: hidden; }
  .prail i { position: absolute; left: 0; right: 0; height: 90px; border-radius: 2px; background: linear-gradient(180deg, transparent, #67e8f9, transparent);
    box-shadow: 0 0 10px #22d3ee; animation: prail 4.5s linear infinite; }
  @keyframes prail { 0% { top: -90px; } 100% { top: 100%; } }

  .unit { position: relative; grid-column: 1; min-height: 0; }
  .unit .face { position: absolute; inset: 1px 5px 1px 6px; border-radius: 2px; overflow: hidden; }
  .dev { cursor: default; }
  .unit { position: relative; }
  .nuc.dev { position: absolute; }
  .dev.mon { cursor: pointer; }
  .dev .ring { position: absolute; inset: -1px; border-radius: 3px; pointer-events: none; z-index: 6; opacity: 0; transition: opacity .15s ease;
    box-shadow: 0 0 0 2px #22d3ee, 0 0 16px rgba(34,211,238,.75), inset 0 0 10px rgba(34,211,238,.25); }
  .dev.hl .ring, .dev.xh .ring { opacity: 1; }
  .dev.xh .ring { box-shadow: 0 0 0 2px #a78bfa, 0 0 18px rgba(167,139,250,.8), inset 0 0 10px rgba(167,139,250,.25); animation: xpulse 1.4s ease-in-out infinite; }
  @keyframes xpulse { 0%,100% { opacity: .65; } 50% { opacity: 1; } }

  /* chassis finishes */
  .silver { background: linear-gradient(180deg, #e3e7ec 0%, #c9cfd6 18%, #b9c0c9 50%, #cdd3da 82%, #a9b1ba 100%);
    box-shadow: inset 0 1px 0 rgba(255,255,255,.8), inset 0 -1px 0 rgba(0,0,0,.35), 0 1px 2px rgba(0,0,0,.6); }
  .black { background: linear-gradient(180deg, #23262b 0%, #15171b 30%, #0d0e11 70%, #1a1c20 100%);
    box-shadow: inset 0 1px 0 rgba(255,255,255,.09), inset 0 -1px 0 rgba(0,0,0,.8), 0 1px 2px rgba(0,0,0,.7); }
  .matte { background: linear-gradient(180deg, #1b1c1f 0%, #101113 50%, #0a0b0c 100%);
    box-shadow: inset 0 1px 0 rgba(255,255,255,.06), inset 0 -1px 0 #000, 0 1px 2px rgba(0,0,0,.7); }
  .gap { background: repeating-linear-gradient(180deg, #05070a 0 3px, #070a0f 3px 4px); box-shadow: inset 0 3px 8px rgba(0,0,0,.95); }
  .ear { position: absolute; top: 0; bottom: 0; width: 9px; background: linear-gradient(90deg, #2a2f38, #171a20); }
  .ear.l { left: 0; } .ear.r { right: 0; }
  .screw { position: absolute; width: 6px; height: 6px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #d1d5db, #6b7280 60%, #374151);
    left: 50%; margin-left: -3px; }
  .lbl { position: absolute; font-size: 10px; line-height: 1; letter-spacing: .3px; white-space: nowrap; pointer-events: none; z-index: 3; }
  .lbl b { font-weight: 700; }
  .lbl.dk { color: #1f2937; } .lbl.lt { color: #e5e7eb; text-shadow: 0 1px 1px #000; }
  .lbl.tag { background: #f3f4f6; color: #111827; padding: 2px 4px; border-radius: 1px; font-size: 8.5px; font-weight: 600; box-shadow: 0 1px 1px rgba(0,0,0,.5); text-shadow: none; }

  /* LEDs */
  .led { position: absolute; border-radius: 50%; z-index: 3; background: var(--c, #34d399); box-shadow: 0 0 5px var(--c, #34d399), 0 0 10px var(--c, #34d399); }
  .led.sq { border-radius: 2px; }
  .anim .led.pulse { animation: ledpulse 2.4s ease-in-out infinite; }
  .anim .led.pulse.d2 { animation-delay: .8s; } .anim .led.pulse.d3 { animation-delay: 1.5s; }
  @keyframes ledpulse { 0%,100% { opacity: 1; filter: brightness(1.1);} 50% { opacity: .55; filter: brightness(.8);} }
  .led.blue { --c: #3b82f6; } .led.cyan { --c: #22d3ee; } .led.green { --c: #22c55e; } .led.red { --c: #ef4444; } .led.amber { --c: #f59e0b; }
  .led.off { background: #3f1d1d; box-shadow: none; animation: none !important; }
  .ring-btn { position: absolute; border-radius: 50%; z-index: 3; background: radial-gradient(circle, #0b1220 45%, #38bdf8 52%, #0ea5e9 70%, #0b1220 76%);
    box-shadow: 0 0 8px #38bdf8, 0 0 16px rgba(56,189,248,.6); }
  .anim .ring-btn { animation: ringb 3s ease-in-out infinite; }
  @keyframes ringb { 0%,100% { box-shadow: 0 0 7px #38bdf8, 0 0 14px rgba(56,189,248,.55);} 50% { box-shadow: 0 0 11px #7dd3fc, 0 0 22px rgba(56,189,248,.85);} }
  .ring-btn.bad { background: radial-gradient(circle, #0b1220 45%, #f87171 52%, #ef4444 70%, #0b1220 76%); box-shadow: 0 0 10px #ef4444; }

  /* vents */
  .vent { position: absolute; background-image: radial-gradient(circle, #050608 0 1px, transparent 1.4px); background-size: 4px 4px; opacity: .9; }
  .slots { position: absolute; background: repeating-linear-gradient(90deg, #050608 0 2px, transparent 2px 6px); opacity: .85; }
  .hslits { position: absolute; background: repeating-linear-gradient(180deg, rgba(0,0,0,.65) 0 1.5px, transparent 1.5px 5px); }

  /* drive bays */
  .bay { position: absolute; border-radius: 1px; background: linear-gradient(180deg, #d5dae0, #c2c8d0 60%, #b4bcc5);
    box-shadow: inset 0 0 0 1px rgba(75,85,99,.55), inset 0 1px 0 rgba(255,255,255,.7); }
  .bay::after { content: ''; position: absolute; left: 12%; right: 12%; bottom: 3px; height: 2px; border-radius: 1px; background: rgba(55,65,81,.45); }
  .bay .dl { position: absolute; width: 3px; height: 3px; border-radius: 50%; right: 5px; top: 50%; margin-top: -1.5px; background: #60a5fa; box-shadow: 0 0 4px #3b82f6; }
  .anim .bay .dl { animation: ledpulse 3.1s ease-in-out infinite; }

  /* UniFi LCM */
  .lcm { position: absolute; border-radius: 3px; background: radial-gradient(circle at 50% 40%, #3b82f6, #1d4ed8 70%, #1e3a8a);
    box-shadow: 0 0 8px rgba(59,130,246,.9), inset 0 0 0 1px rgba(191,219,254,.6); }
  .lcm::after { content: ''; position: absolute; inset: 28% 22%; border-radius: 1px;
    background: linear-gradient(90deg, rgba(255,255,255,.85) 0 30%, transparent 30% 38%, rgba(255,255,255,.6) 38% 70%, transparent 70%);
    opacity: .8; }
  .anim .lcm { animation: lcms 4s ease-in-out infinite; }
  @keyframes lcms { 0%,100% { filter: brightness(1);} 50% { filter: brightness(1.18);} }

  /* switch ports */
  .ports { position: absolute; display: flex; gap: 2px; align-items: center; }
  .ports .grp { display: grid; gap: 2px; }
  .pj { position: relative; background: #111827; border-radius: 1px; box-shadow: inset 0 0 0 1px #4b5563; }
  .pj::before { content: ''; position: absolute; left: 15%; right: 15%; top: 18%; height: 28%; background: #374151; }
  .pj .pl { position: absolute; width: 2px; height: 2px; border-radius: 50%; left: 1px; top: 1px; background: #22c55e; box-shadow: 0 0 3px #22c55e; opacity: .35; }
  .pj .pl.a { left: auto; right: 1px; background: #f59e0b; box-shadow: 0 0 3px #f59e0b; }
  .sfp { position: relative; background: #9ca3af; border-radius: 1px; box-shadow: inset 0 0 0 1px #374151, inset 0 0 3px #111; }
  .sfp.cabled { background: linear-gradient(180deg, #1e3a8a, #172554); }
  .sfp .pl { position: absolute; width: 2px; height: 2px; left: 50%; margin-left: -1px; top: -3px; border-radius: 50%; background: #22c55e; box-shadow: 0 0 3px #22c55e; opacity: .35; }
  .anim .sw-on .pl.blink { animation: pblink var(--bd, 1.3s) steps(1, end) infinite; animation-delay: var(--bdl, 0s); }
  @keyframes pblink { 0%, 40% { opacity: 1; } 41%, 70% { opacity: .25; } 71%, 85% { opacity: .9; } 86%, 100% { opacity: .4; } }
  .sw-down .pl { background: #ef4444 !important; box-shadow: 0 0 3px #ef4444 !important; opacity: .9 !important; animation: none !important; }
  .ether .pj { box-shadow: inset 0 0 0 1px #60a5fa, 0 0 4px rgba(59,130,246,.75); }

  /* cables (U26 / U27 / U25) */
  .cables { position: absolute; inset: 0; pointer-events: none; z-index: 2; }
  .cables path { fill: none; stroke-linecap: round; }

  /* NUCs */
  .shelf { position: absolute; inset: 0; background: linear-gradient(180deg, #0a0b0d, #050608); }
  .nuc { position: absolute; border-radius: 3px; }
  .nuc.silv { background: linear-gradient(180deg, #e5e7eb, #c7ccd3 50%, #aeb5be); box-shadow: inset 0 1px 0 #fff, 0 2px 4px rgba(0,0,0,.7); }
  .nuc.blk { background: linear-gradient(180deg, #26292e, #141619 55%, #0b0c0e); box-shadow: inset 0 1px 0 rgba(255,255,255,.12), 0 2px 4px rgba(0,0,0,.7); }
  .nuc .fp { position: absolute; left: 8%; top: 30%; display: flex; gap: 5px; }
  .nuc .fp i { display: block; width: 9px; height: 4px; border-radius: 1px; background: #1f2937; box-shadow: inset 0 0 0 1px #4b5563; }
  .nuc .fp i.usbc { width: 7px; border-radius: 2px; }
  .nuc .tag { position: absolute; right: 8%; bottom: 12%; }

  /* UPS load bars */
  .lbar { position: absolute; height: 4px; border-radius: 2px; background: rgba(148,163,184,.22); overflow: hidden; z-index: 3; box-shadow: inset 0 0 0 1px rgba(0,0,0,.5); }
  .lbar i { position: absolute; left: 0; top: 0; bottom: 0; width: 0; border-radius: 2px; background: linear-gradient(90deg, #22d3ee, #3b82f6); transition: width .6s ease; }
  .lbar i.warn { background: linear-gradient(90deg, #fbbf24, #f59e0b); } .lbar i.bad { background: linear-gradient(90deg, #f87171, #ef4444); }
  .anim .lbar i::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,.45), transparent); animation: barsweep 2.6s linear infinite; }
  @keyframes barsweep { 0% { transform: translateX(-100%);} 100% { transform: translateX(100%);} }
  .mini { position: absolute; z-index: 3; font-size: 8.5px; color: #cbd5e1; font-variant-numeric: tabular-nums; letter-spacing: .2px; white-space: nowrap; pointer-events: none; }

  /* PDU */
  .rocker { position: absolute; border-radius: 2px; background: linear-gradient(180deg, #f87171, #dc2626 55%, #991b1b); box-shadow: 0 0 6px rgba(239,68,68,.85), inset 0 1px 0 rgba(255,255,255,.35); z-index: 3; }
  .brand { position: absolute; z-index: 3; font-size: 8px; letter-spacing: .4px; color: #d1d5db; white-space: nowrap; pointer-events: none; font-weight: 600; }
  .brand small { display: block; font-size: 6.5px; font-weight: 400; color: #9ca3af; letter-spacing: .2px; }

  /* TrippLite LCD */
  .lcd { position: absolute; border-radius: 2px; z-index: 3; background: linear-gradient(160deg, #1d4ed8, #1e40af 60%, #1e3a8a); color: #dbeafe;
    box-shadow: 0 0 12px rgba(59,130,246,.9), inset 0 0 0 1px rgba(147,197,253,.7); padding: 3px 5px; font-family: "Roboto Mono", ui-monospace, Menlo, monospace;
    display: grid; grid-template-columns: 1fr 1fr; gap: 0 4px; align-content: center; }
  .lcd .k { font-size: 6.5px; opacity: .8; letter-spacing: .4px; }
  .lcd .v { font-size: 12px; font-weight: 700; line-height: 1.05; color: #eff6ff; text-shadow: 0 0 4px rgba(191,219,254,.9); }
  .anim .lcd { animation: lcms 3.6s ease-in-out infinite; }
  .lcd.bad { background: linear-gradient(160deg, #b91c1c, #7f1d1d); box-shadow: 0 0 12px rgba(239,68,68,.9); }
  .handle { position: absolute; border-radius: 4px; background: linear-gradient(90deg, #6b7280, #d1d5db 20%, #9ca3af 50%, #e5e7eb 80%, #6b7280); box-shadow: 0 1px 2px #000; }
  .hbar { position: absolute; height: 5px; border-radius: 3px; background: linear-gradient(180deg, #e5e7eb, #9ca3af 50%, #4b5563); box-shadow: 0 1px 2px #000; }
  .mesh { position: absolute; background-color: #0b0c0e; background-image: radial-gradient(circle, #2a2e35 0 1px, transparent 1.3px); background-size: 4px 4px;
    box-shadow: inset 0 0 10px #000; }
  .mesh.hex { background-image: radial-gradient(circle, #262a31 0 1.2px, transparent 1.6px); background-size: 5px 4px; }
  .bluray { position: absolute; border-radius: 1px; background: linear-gradient(180deg, #1f2329, #0c0e11); box-shadow: inset 0 0 0 1px #2f353e; }
  .bluray::after { content: ''; position: absolute; left: 8%; right: 8%; top: 45%; height: 1px; background: #4b5563; }
  .bluray span { position: absolute; right: 6%; bottom: 0; font-size: 5.5px; color: #9ca3af; line-height: 1; }
  .logo-badge { position: absolute; border-radius: 2px; background: #e5e7eb; color: #111827; font-size: 7px; font-weight: 700; display: grid; place-items: center; z-index: 3; }

  /* side summary */
  .side { display: grid; gap: 12px; align-content: start; }
  .body.stack .side { grid-template-columns: minmax(0, 1fr); }
  .panel { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 11px 13px 12px; min-width: 0; overflow: hidden; }
  .panel h3 { margin: 0 0 8px; font-size: 11px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: var(--sub); display: flex; justify-content: space-between; align-items: center; }
  .panel h3 span { font-weight: 500; letter-spacing: .2px; text-transform: none; color: var(--muted); font-size: 11px; }
  .rp { display: flex; align-items: baseline; gap: 6px; }
  .rp .big { font-size: 34px; font-weight: 700; line-height: 1; font-variant-numeric: tabular-nums; }
  .rp .wu { font-size: 14px; color: var(--sub); }
  .rp .rt { margin-left: auto; font-size: 11px; color: var(--muted); text-align: right; }
  .meter { position: relative; height: 8px; border-radius: 4px; margin-top: 10px; background: rgba(148,163,184,.16); overflow: hidden; }
  .meter i { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 4px; background: linear-gradient(90deg, #22d3ee, #3b82f6 70%, #6366f1); transition: width .8s ease; }
  .anim .meter i::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,.5) 50%, transparent 100%); animation: barsweep 2.4s linear infinite; }
  .meter .ticks { position: absolute; inset: 0; background: repeating-linear-gradient(90deg, transparent 0 calc(10% - 1px), rgba(0,0,0,.35) calc(10% - 1px) 10%); }
  .mscale { display: flex; justify-content: space-between; font-size: 9.5px; color: var(--muted); margin-top: 3px; }

  .ups { display: grid; gap: 9px; }
  .ur { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 8px; padding: 7px 8px; border-radius: 8px; background: rgba(15,23,42,.35); border: 1px solid transparent; cursor: pointer; transition: border-color .15s, background .15s; }
  :host([data-theme="light"]) .ur { background: rgba(15,23,42,.04); }
  .ur:hover, .ur.hl, .ur.xh { border-color: rgba(34,211,238,.7); background: rgba(34,211,238,.07); }
  .ur .un { font-size: 12.5px; font-weight: 600; display: flex; align-items: center; gap: 6px; white-space: nowrap; overflow: hidden; }
  .ur .un small { color: var(--muted); font-weight: 500; font-size: 10.5px; }
  .ur .us { font-size: 11px; font-weight: 600; white-space: nowrap; }
  .ur .us.ok { color: var(--ok); } .ur .us.warn { color: var(--warn); } .ur .us.bad { color: var(--bad); }
  .ur .ub { grid-column: 1 / -1; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 3px; }
  .g .gl { display: flex; justify-content: space-between; font-size: 10.5px; color: var(--sub); margin-bottom: 3px; }
  .g .gl b { color: var(--text); font-weight: 600; font-variant-numeric: tabular-nums; }
  .g .gt { height: 5px; border-radius: 3px; background: rgba(148,163,184,.18); overflow: hidden; }
  .g .gf { height: 100%; border-radius: 3px; background: linear-gradient(90deg, #22d3ee, #3b82f6); transition: width .6s ease; }
  .g .gf.bat { background: linear-gradient(90deg, #34d399, #10b981); }
  .g .gf.warn { background: linear-gradient(90deg, #fbbf24, #f59e0b); } .g .gf.bad { background: linear-gradient(90deg, #f87171, #ef4444); }
  .sdot { width: 7px; height: 7px; border-radius: 50%; background: var(--ok); box-shadow: 0 0 5px var(--ok); flex: none; }
  .anim .sdot { animation: ledpulse 2.4s ease-in-out infinite; }
  .sdot.warn { background: var(--warn); box-shadow: 0 0 5px var(--warn); } .sdot.bad { background: var(--bad); box-shadow: 0 0 5px var(--bad); }

  table.sw { width: 100%; border-collapse: collapse; font-size: 11.5px; }
  table.sw th { text-align: right; font-weight: 500; color: var(--muted); font-size: 10px; padding: 0 0 5px 6px; }
  table.sw th:first-child { text-align: left; padding-left: 6px; }
  table.sw td { text-align: right; padding: 6px 0 6px 6px; border-top: 1px solid var(--border); font-variant-numeric: tabular-nums; white-space: nowrap; }
  table.sw td:first-child { text-align: left; padding-left: 6px; font-weight: 600; }
  table.sw td.nm { display: flex; align-items: center; gap: 6px; }
  table.sw tr.srow { cursor: pointer; }
  table.sw tr.srow:hover td, table.sw tr.srow.hl td, table.sw tr.srow.xh td { background: rgba(34,211,238,.07); }
  table.sw td.warn { color: var(--warn); } table.sw td.bad { color: var(--bad); }

  .legend { display: grid; grid-template-columns: 34px minmax(0, 1fr); gap: 3px 6px; font-size: 11.5px; }
  .legend .lu { color: var(--muted); font-family: "Roboto Mono", ui-monospace, Menlo, monospace; font-size: 10.5px; text-align: right; padding-top: 1px; }
  .legend .ld { display: flex; gap: 6px; align-items: baseline; min-width: 0; cursor: default; border-radius: 4px; padding: 0 4px; }
  .legend .ld.mon { cursor: pointer; }
  .legend .ld b { font-weight: 600; white-space: nowrap; }
  .legend .ld span { color: var(--sub); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .legend .ld:hover, .legend .ld.hl, .legend .ld.xh { background: rgba(34,211,238,.10); }
  .legend .ld.gap { color: var(--muted); font-style: italic; background: none; box-shadow: none; }
  .legend .ld.gap b { font-weight: 400; color: var(--muted); }

  /* popover */
  .pop { position: absolute; z-index: 20; width: 330px; background: #0b1220; color: #e5e7eb; border: 1px solid rgba(148,163,184,.3); border-radius: 12px;
    box-shadow: 0 12px 32px rgba(0,0,0,.55); padding: 12px 14px 10px; pointer-events: none; opacity: 0; transform: translateY(4px) scale(.98);
    transition: opacity .14s ease, transform .14s ease; font-size: 12px; }
  :host([data-theme="light"]) .pop { background: #ffffff; color: #0f172a; border-color: rgba(15,23,42,.14); box-shadow: 0 10px 30px rgba(15,23,42,.18); }
  .pop.show { opacity: 1; transform: none; }
  .pop .ph { display: flex; align-items: center; gap: 9px; }
  .pop .ub { flex: none; min-width: 40px; height: 32px; padding: 0 6px; border-radius: 8px; display: grid; place-items: center; font-size: 11px; font-weight: 700;
    color: #67e8f9; background: rgba(34,211,238,.12); border: 1px solid rgba(34,211,238,.4); font-family: "Roboto Mono", ui-monospace, Menlo, monospace; white-space: nowrap; }
  .pop .pt { min-width: 0; }
  .pop .pn { font-size: 14px; font-weight: 600; line-height: 1.2; white-space: nowrap; }
  .pop .pm { font-size: 11px; color: var(--sub); margin-top: 2px; white-space: nowrap; }
  .pop .pst { margin-left: auto; font-size: 10px; font-weight: 700; letter-spacing: .5px; text-transform: uppercase; padding: 3px 8px; border-radius: 999px; white-space: nowrap; }
  .pst.ok { color: var(--ok); background: rgba(52,211,153,.14); }
  .pst.warn { color: var(--warn); background: rgba(251,191,36,.14); }
  .pst.bad { color: var(--bad); background: rgba(248,113,113,.14); }
  .pst.idle { color: var(--sub); background: rgba(148,163,184,.14); }
  .pop .rows { margin-top: 9px; padding-top: 8px; border-top: 1px solid var(--border); display: grid; gap: 5px; }
  .pop .r { display: flex; justify-content: space-between; gap: 12px; align-items: baseline; }
  .pop .k { color: var(--sub); white-space: nowrap; }
  .pop .v { text-align: right; font-weight: 500; font-variant-numeric: tabular-nums; }
  .pop .v.mono { font-family: "Roboto Mono", ui-monospace, Menlo, monospace; font-size: 11.5px; }
  .pop .v.warn { color: var(--warn); } .pop .v.bad { color: var(--bad); } .pop .v.ok { color: var(--ok); }
  .pop .bars { display: grid; gap: 6px; margin-top: 9px; padding-top: 8px; border-top: 1px solid var(--border); }
  .pop .hint { margin-top: 9px; padding-top: 7px; border-top: 1px solid var(--border); font-size: 10.5px; color: var(--muted); }
  .pop .chips2 { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 9px; padding-top: 8px; border-top: 1px solid var(--border); }
  .pop .chips2 span { font-size: 10.5px; padding: 2px 7px; border-radius: 999px; background: rgba(99,102,241,.16); border: 1px solid rgba(129,140,248,.35); }
  .pop .chips2 em { flex-basis: 100%; font-style: normal; font-size: 10.5px; color: var(--sub); }

  /* health / alert banner */
  .alert { display: none; align-items: center; gap: 12px; margin: 12px 18px 0; padding: 9px 14px; border-radius: 10px;
    background: linear-gradient(90deg, rgba(239,68,68,.26), rgba(239,68,68,.12)); border: 1px solid rgba(248,113,113,.75); color: #fecaca; }
  .alert.show { display: flex; }
  .anim .alert.show { animation: alertpulse 1.3s ease-in-out infinite; }
  @keyframes alertpulse { 0%,100% { box-shadow: 0 0 0 0 rgba(239,68,68,.55); }
    50% { box-shadow: 0 0 0 4px rgba(239,68,68,.18), 0 0 22px rgba(239,68,68,.55); } }
  .alert .ai { flex: none; width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; background: #ef4444; color: #fff; font-weight: 800; font-size: 15px; box-shadow: 0 0 10px rgba(239,68,68,.9); }
  .alert .at { font-size: 13.5px; font-weight: 700; letter-spacing: .3px; color: #fee2e2; min-width: 0; }
  .alert .at b { color: #fff; }
  .alert .ad { margin-left: auto; font-size: 11px; color: #fca5a5; white-space: nowrap; }
  :host([data-theme="light"]) .alert .at, :host([data-theme="light"]) .alert .at b { color: #7f1d1d; }

  /* down state */
  .dev.down > .ring { opacity: 1 !important; box-shadow: 0 0 0 2px #ef4444, 0 0 18px rgba(239,68,68,.85), inset 0 0 14px rgba(239,68,68,.35) !important; }
  .anim .dev.down > .ring { animation: downpulse 1.1s ease-in-out infinite; }
  @keyframes downpulse { 0%,100% { opacity: .55 !important; } 50% { opacity: 1 !important; } }
  .dev.down .led, .dev.down .bay .dl, .dev.down .ring-btn { background: #7f1d1d !important; box-shadow: none !important; animation: none !important; filter: none !important; }
  .dev.down .lcm { background: radial-gradient(circle at 50% 40%, #7f1d1d, #450a0a) !important; box-shadow: 0 0 6px rgba(239,68,68,.6) !important; animation: none !important; }
  .dev.down .lcd { background: linear-gradient(160deg, #b91c1c, #7f1d1d) !important; box-shadow: 0 0 12px rgba(239,68,68,.9) !important; }
  .dev.down .face { filter: saturate(.55) brightness(.85); }
  .dev.down .pl { background: #ef4444 !important; box-shadow: 0 0 3px #ef4444 !important; opacity: .85 !important; animation: none !important; }
  .dev.down .lbl.tag { visibility: hidden; }
  .dbadge { position: absolute; z-index: 7; right: 10px; top: 50%; transform: translateY(-50%); display: none; padding: 1px 6px; border-radius: 3px;
    background: #dc2626; color: #fff; font-size: 9px; font-weight: 800; letter-spacing: 1px; line-height: 1.5; box-shadow: 0 0 8px rgba(239,68,68,.9); pointer-events: none; }
  .dev.down > .dbadge { display: block; }
  .anim .dev.down > .dbadge { animation: ledpulse 1.1s ease-in-out infinite; }
  .nuc .dbadge { right: 6px; top: 7px; transform: none; font-size: 8px; }
  .legend .ld.down b { color: var(--bad); }
  .legend .ld .dtag { display: none; font-style: normal; font-size: 9px; font-weight: 800; color: #fff; background: #dc2626; border-radius: 3px; padding: 0 4px; letter-spacing: .6px; }
  .legend .ld.down .dtag { display: inline-block; }
  .ur.down, table.sw tr.down td { background: rgba(239,68,68,.10); }

  @media (prefers-reduced-motion: reduce) { .anim * { animation: none !important; } }
  :host([data-anim="off"]) .anim *, :host([data-anim="off"]) .prail i, :host([data-anim="off"]) .pw .sweep { animation: none !important; }
  `;

  // ---------------------------------------------------------------- generic hardware faceplate renderers
  const led = (cls, style, extra = '') => '<i class="led ' + cls + ' ' + extra + '" style="' + style + '"></i>';
  const ears = (n, silver) => {
    const col = silver ? 'background:linear-gradient(90deg,#cfd5dc,#a7afb8);' : '';
    let h = '<i class="ear l" style="' + col + '"></i><i class="ear r" style="' + col + '"></i>';
    const ys = n >= 3 ? [12, 50, 88] : n === 2 ? [22, 78] : [50];
    ys.forEach((y) => { h += '<i class="screw" style="top:calc(' + y + '% - 3px);left:4.5px;margin-left:-3px"></i><i class="screw" style="top:calc(' + y + '% - 3px);left:auto;right:4.5px;margin-left:0;margin-right:-3px"></i>'; });
    return h;
  };
  const tag = (txt, style) => '<span class="lbl tag" style="' + style + '">' + esc(txt) + '</span>';

  function portsRJ(count, cols, w, h, blinkFrom) {
    let h2 = '';
    for (let i = 0; i < count; i++) {
      const blink = i >= blinkFrom && (i * 7) % 3 !== 0;
      const dur = (1.1 + ((i * 37) % 9) / 10).toFixed(2), del = (((i * 53) % 17) / 10).toFixed(2);
      h2 += '<i class="pj" style="width:' + w + 'px;height:' + h + 'px"><i class="pl' + (blink ? ' blink' : '') + '" style="--bd:' + dur + 's;--bdl:' + del + 's"></i>' +
        (i % 4 === 1 ? '<i class="pl a' + (blink ? ' blink' : '') + '" style="--bd:' + dur + 's;--bdl:' + del + 's"></i>' : '') + '</i>';
    }
    return '<span class="grp" style="grid-template-columns:repeat(' + cols + ', ' + w + 'px);grid-auto-flow:column;grid-template-rows:repeat(2, ' + h + 'px)">' + h2 + '</span>';
  }
  function portsSFP(count, w, h, cabled) {
    let s = '<span class="grp" style="grid-template-columns:repeat(' + Math.ceil(count / 2) + ', ' + w + 'px);grid-auto-flow:column;grid-template-rows:repeat(2, ' + h + 'px)">';
    for (let i = 0; i < count; i++) {
      const dur = (1.2 + ((i * 31) % 8) / 10).toFixed(2), del = (((i * 41) % 13) / 10).toFixed(2);
      s += '<i class="sfp' + (cabled.includes(i) ? ' cabled' : '') + '" style="width:' + w + 'px;height:' + h + 'px"><i class="pl' + (cabled.includes(i) ? ' blink' : '') + '" style="--bd:' + dur + 's;--bdl:' + del + 's"></i></i>';
    }
    return s + '</span>';
  }

  function drawFaceplate(u) {
    const dev = (u.devs && u.devs[0]) || {};
    const lbl = u.label || dev.name || '';
    const ether = !!dev.etherlighting;
    switch (u.kind) {
      case 'router':
        return '<div class="face black">' +
          '<div style="position:absolute;left:14%;right:14%;top:12%;bottom:12%;border-radius:3px;background:linear-gradient(135deg,#1c2129,#0c0e12 60%,#171b22);box-shadow:inset 0 0 0 1px #2b3340,0 2px 6px #000">' +
            '<div class="slots" style="left:5%;top:22%;width:24%;height:56%;opacity:.7"></div>' +
            '<div class="ports" style="left:36%;top:50%;transform:translateY(-50%)">' + portsRJ(4, 2, 10, 7, 0) + portsSFP(2, 12, 7, [0, 1]) + '</div>' +
            led('b', 'right:10%;top:50%;transform:translateY(-50%)', 'pulse') +
          '</div>' +
          tag(lbl, 'right:3%;top:50%;transform:translateY(-50%)') + '</div>';
      case 'switch-24':
        return '<div class="face silver">' +
          '<div class="lcm" style="left:4%;top:50%;transform:translateY(-50%);width:18px;height:18px"></div>' +
          '<div class="ports' + (ether ? ' ether' : '') + '" style="left:11%;top:50%;transform:translateY(-50%)">' +
            portsRJ(8, 4, 9, 7, 0) + portsRJ(8, 4, 9, 7, 2) + portsRJ(8, 4, 9, 7, 4) +
          '</div>' +
          '<div class="ports" style="right:14%;top:50%;transform:translateY(-50%)">' + portsSFP(4, 11, 7, [0, 1, 2]) + '</div>' +
          tag(lbl, 'right:2.5%;top:50%;transform:translateY(-50%)') + '</div>';
      case 'switch-16':
        return '<div class="face silver">' +
          '<div class="lcm" style="left:4%;top:50%;transform:translateY(-50%);width:18px;height:18px"></div>' +
          '<div class="ports' + (ether ? ' ether' : '') + '" style="left:14%;top:50%;transform:translateY(-50%)">' +
            portsRJ(8, 4, 10, 7, 0) + portsRJ(8, 4, 10, 7, 1) +
          '</div>' +
          '<div class="ports" style="right:15%;top:50%;transform:translateY(-50%)">' + portsSFP(2, 12, 7, [0, 1]) + '</div>' +
          tag(lbl, 'right:2.5%;top:50%;transform:translateY(-50%)') + '</div>';
      case 'switch-8':
        return '<div class="face silver">' +
          '<div class="lcm" style="left:4%;top:50%;transform:translateY(-50%);width:18px;height:18px"></div>' +
          '<div class="ports' + (ether ? ' ether' : '') + '" style="left:18%;top:50%;transform:translateY(-50%)">' +
            portsSFP(8, 12, 8, [0, 1, 2, 3, 4]) +
          '</div>' +
          tag(lbl, 'right:2.5%;top:50%;transform:translateY(-50%)') + '</div>';
      case 'nas':
        return '<div class="face silver">' +
          '<div class="lcm" style="left:3.5%;top:50%;transform:translateY(-50%);width:22px;height:22px"></div>' +
          '<div style="position:absolute;left:11%;right:15%;top:14%;bottom:14%;display:grid;grid-template-columns:repeat(7,1fr);gap:3px">' +
            Array.from({ length: 7 }, (_, i) => '<div style="background:linear-gradient(180deg,#d8dee6,#aeb6c2);border-radius:2px;box-shadow:inset 0 0 0 1px #7c8591;position:relative">' + led('b', 'left:50%;top:16%;transform:translateX(-50%)', i % 2 === 0 ? 'blink' : '') + '</div>').join('') +
          '</div>' +
          tag(lbl, 'right:2.5%;top:50%;transform:translateY(-50%)') + '</div>';
      case 'nvr':
        return '<div class="face silver">' +
          '<div class="lcm" style="left:3.5%;top:50%;transform:translateY(-50%);width:18px;height:18px"></div>' +
          '<div style="position:absolute;left:11%;right:16%;top:18%;bottom:18%;display:grid;grid-template-columns:repeat(4,1fr);gap:4px">' +
            Array.from({ length: 4 }, (_, i) => '<div style="background:linear-gradient(180deg,#cfd6de,#a3acb8);border-radius:2px;box-shadow:inset 0 0 0 1px #7c8591;position:relative">' + led('g', 'right:5px;top:50%;transform:translateY(-50%)', i < 3 ? 'blink' : '') + '</div>').join('') +
          '</div>' +
          tag(lbl, 'right:2.5%;top:50%;transform:translateY(-50%)') + '</div>';
      case 'server-1u':
      case 'server-2u':
      case 'server-3u': {
        const bays = u.kind === 'server-1u' ? 4 : u.kind === 'server-2u' ? 8 : 12;
        const rows = u.kind === 'server-1u' ? 1 : u.kind === 'server-2u' ? 2 : 3;
        const cols = bays / rows;
        return '<div class="face dark">' +
          '<i class="handle" style="left:2%;top:18%;width:6px;height:64%"></i><i class="handle" style="right:2%;top:18%;width:6px;height:64%"></i>' +
          '<div style="position:absolute;left:7%;right:22%;top:14%;bottom:14%;display:grid;grid-template-columns:repeat(' + cols + ',1fr);grid-template-rows:repeat(' + rows + ',1fr);gap:3px">' +
            Array.from({ length: bays }, (_, i) => '<div style="background:linear-gradient(180deg,#1f2630,#11151b);border-radius:2px;box-shadow:inset 0 0 0 1px #2f3846;position:relative">' + led('g', 'left:4px;top:50%;transform:translateY(-50%)', i % 3 === 0 ? 'blink' : '') + '</div>').join('') +
          '</div>' +
          '<div style="position:absolute;right:5%;top:50%;transform:translateY(-50%);display:flex;align-items:center;gap:6px">' +
            led('b', 'position:static', 'pulse') +
            '<span class="lbl tag" style="position:static;transform:none">' + esc(lbl) + '</span>' +
          '</div>' + '</div>';
      }
      case 'shelf':
        return '<div class="face black">' +
          '<div style="position:absolute;left:6%;right:6%;bottom:10%;height:5px;background:#262d38;border-radius:1px"></div>' +
          '<div style="position:absolute;left:18%;width:28%;top:16%;bottom:20%;border-radius:3px;background:linear-gradient(180deg,#232a36,#12161e);box-shadow:inset 0 0 0 1px #364152">' +
            led('b', 'left:8px;top:50%;transform:translateY(-50%)', 'pulse') +
            tag(lbl, 'right:6px;top:50%;transform:translateY(-50%)') +
          '</div>' +
          '<div style="position:absolute;right:18%;width:22%;top:22%;bottom:20%;border-radius:3px;background:linear-gradient(180deg,#1f2632,#10141b);box-shadow:inset 0 0 0 1px #2f3948">' +
            led('g', 'left:7px;top:50%;transform:translateY(-50%)') +
          '</div></div>';
      case 'pdu':
        return '<div class="face black">' +
          '<span class="brand" style="left:4%;top:50%;transform:translateY(-50%);font-size:10px;letter-spacing:1px">RACK<span style="color:#ef4444">·</span>PDU</span>' +
          '<div style="position:absolute;left:22%;right:22%;top:25%;bottom:25%;display:flex;justify-content:space-around;align-items:center;opacity:.55">' +
            Array.from({ length: 10 }, () => '<i style="width:11px;height:9px;border-radius:2px;background:#050608;box-shadow:inset 0 0 0 1px #2b3038"></i>').join('') + '</div>' +
          tag(lbl, 'right:9%;top:50%;transform:translateY(-50%)') +
          '<i class="rocker" style="right:3.2%;top:16%;width:13px;height:68%"></i></div>';
      case 'ups-1u':
        return '<div class="face black">' +
          '<div class="vent" style="left:5%;top:20%;width:42%;height:60%"></div>' +
          '<div class="lcd" data-lcd="' + esc(dev.ups_id || '') + '" style="left:51%;top:16%;width:22%;height:68%"><span class="k">BATT</span><span class="k">LOAD</span><span class="v" data-lb>—</span><span class="v" data-ll>—</span></div>' +
          tag(lbl, 'right:3%;top:50%;transform:translateY(-50%)') + '</div>';
      case 'ups-2u':
        return '<div class="face black">' +
          '<i class="handle" style="left:2%;top:16%;width:7px;height:68%"></i><i class="handle" style="right:2%;top:16%;width:7px;height:68%"></i>' +
          '<div class="vent" style="left:8%;top:18%;width:46%;height:64%"></div>' +
          '<div class="lcd" data-lcd="' + esc(dev.ups_id || '') + '" style="left:58%;top:18%;width:22%;height:64%"><span class="k">BATT</span><span class="k">LOAD</span><span class="v" data-lb>—</span><span class="v" data-ll>—</span></div>' +
          tag(lbl, 'right:5%;bottom:10%') + '</div>';
      case 'battery-2u':
        return '<div class="face black">' +
          '<i class="handle" style="left:2%;top:16%;width:7px;height:68%"></i><i class="handle" style="right:2%;top:16%;width:7px;height:68%"></i>' +
          '<div class="hslits" style="left:8%;right:8%;top:14%;height:24%"></div>' +
          '<i class="hbar" style="left:14%;right:14%;top:50%;margin-top:-2px"></i>' +
          '<div class="hslits" style="left:8%;right:8%;bottom:14%;height:24%"></div>' +
          tag(lbl, 'right:5%;top:50%;transform:translateY(-50%)') + '</div>';
      case 'cable-mgmt':
        return '<div class="face black">' +
          '<div style="position:absolute;left:5%;right:5%;top:22%;bottom:22%;border-radius:2px;background:repeating-linear-gradient(90deg,#161a20 0 4px,#0b0d11 4px 6px);box-shadow:inset 0 0 0 1px #262c36"></div>' +
          (lbl ? tag(lbl, 'right:3%;top:50%;transform:translateY(-50%);opacity:.75') : '') + '</div>';
      case 'open':
      default:
        return '<div class="face open"><span style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:10px;letter-spacing:1.2px;color:#475569;text-transform:uppercase">' + esc(lbl || 'Open Space') + '</span></div>';
    }
  }

  // ---------------------------------------------------------------- card element
  class ServerRackCard extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this._built = false;
      this._onX = (e) => this._externalHighlight(e);
      this._hoverEl = null;
      this._hoverId = null;
    }

    static getConfigElement() { return document.createElement(EDITOR_TAG); }
    static getStubConfig() { return createDefaultConfig(); }

    setConfig(config) {
      this._config = mergeConfig(config);
      this._indexConfig();
      this._built = false;
      this._build();
      if (this._hass) this._update();
    }

    set hass(hass) {
      this._hass = hass;
      if (!this._config) { this._config = createDefaultConfig(); this._indexConfig(); }
      if (!this._built) this._build();
      this._applyTheme();
      this._update();
    }
    get hass() { return this._hass; }
    getCardSize() { return 20; }
    getGridOptions() { return { columns: 'full', min_columns: 6, rows: 'auto' }; }

    _indexConfig() {
      const c = this._config;
      this._devMap = {};
      this._swMap = {};
      this._upsMap = {};
      (c.switches || []).forEach((s) => { this._swMap[s.id] = s; });
      (c.ups || []).forEach((u) => { this._upsMap[u.id] = u; });
      (c.units || []).forEach((u) => {
        (u.devs || []).forEach((d) => { this._devMap[d.id] = Object.assign({ unit: u }, d); });
      });
    }

    _stackHost() {
      let n = this;
      while (n) {
        if (n.nodeType === 1 && n.tagName === 'HUI-HORIZONTAL-STACK-CARD') return n;
        if (n.parentNode) n = n.parentNode;
        else { const r = n.getRootNode && n.getRootNode(); n = r && r.host ? r.host : null; }
      }
      return null;
    }
    _syncStack() {
      const hs = this._stackHost();
      if (!hs || !hs.shadowRoot) return;
      const root = hs.shadowRoot.querySelector('#root');
      if (!root) return;
      const w = hs.getBoundingClientRect().width || hs.clientWidth;
      if (!w) return;
      const narrow = w < 1100;
      root.style.flexDirection = narrow ? 'column' : '';
      root.querySelectorAll(':scope > hui-card > *').forEach((c) => {
        c.style.width = narrow ? '100%' : '';
        c.style.flex = narrow ? 'none' : '';
      });
      if (!this._stackRO && window.ResizeObserver) {
        this._stackRO = new ResizeObserver(() => this._syncStack());
        this._stackRO.observe(hs);
      }
    }

    connectedCallback() {
      window.addEventListener(XEVENT, this._onX);
      requestAnimationFrame(() => this._syncStack());
      setTimeout(() => this._syncStack(), 300);
      if (!this._onWinResize) { this._onWinResize = () => this._syncStack(); window.addEventListener('resize', this._onWinResize); }
      if (!this._tick) this._tick = setInterval(() => { if (this._hass && this._built) this._update(); }, 30000);
    }
    disconnectedCallback() {
      window.removeEventListener(XEVENT, this._onX);
      if (this._tick) { clearInterval(this._tick); this._tick = null; }
    }

    _applyTheme() {
      const t = this._config.theme;
      const dark = t === 'light' ? false : t === 'dark' ? true : !(this._hass && this._hass.themes && this._hass.themes.darkMode === false);
      this.setAttribute('data-theme', dark ? 'dark' : 'light');
      this.setAttribute('data-anim', this._config.animate === false ? 'off' : 'on');
    }

    _st(id) { return (id && this._hass && this._hass.states && this._hass.states[id]) || null; }
    _val(id) { const s = this._st(id); if (!s || BAD.includes(String(s.state).toLowerCase())) return null; return String(s.state); }
    _num(id) { const v = this._val(id); if (v == null) return null; const n = parseFloat(v); return Number.isFinite(n) ? n : null; }
    _unit(id) { const s = this._st(id); return (s && s.attributes && s.attributes.unit_of_measurement) || ''; }
    _fmtDur(sec) {
      if (sec == null || !Number.isFinite(sec) || sec < 0) return '—';
      const s = Math.floor(sec), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
      if (d > 0) return d + 'd ' + h + 'h';
      if (h > 0) return h + 'h ' + m + 'm';
      return m + 'm';
    }
    _fmtUptime(id) {
      const v = this._val(id);
      if (!v) return '—';
      const n = parseFloat(v);
      if (Number.isFinite(n)) return this._fmtDur(n);
      const t = Date.parse(v);
      return Number.isNaN(t) ? v : this._fmtDur(Math.max(0, (Date.now() - t) / 1000));
    }

    _health(id) {
      const d = this._devMap[id];
      if (!d) return { down: false, warn: false, st: 'idle', reason: '' };
      if (d.ups_id && this._upsMap[d.ups_id]) {
        const u = this._upsMap[d.ups_id];
        const st = (this._val(u.entities && u.entities.status) || '').toLowerCase();
        if (st.includes('ob') || st.includes('battery') || st.includes('lb')) return { down: true, warn: false, st: 'bad', reason: 'on battery' };
        const ld = this._num(u.entities && u.entities.load);
        if (ld != null && ld > 80) return { down: false, warn: true, st: 'warn', reason: 'high load' };
        return { down: false, warn: false, st: st ? 'ok' : 'idle', reason: '' };
      }
      if (d.sw_id && this._swMap[d.sw_id]) {
        const sw = this._swMap[d.sw_id];
        const st = (this._val(sw.entities && sw.entities.state) || '').toLowerCase();
        if (st === 'disconnected' || st === 'offline' || st === 'off' || st === 'down') return { down: true, warn: false, st: 'bad', reason: 'offline' };
        if (st) return { down: false, warn: false, st: 'ok', reason: '' };
      }
      if (d.ping_entity) {
        const obj = this._st(d.ping_entity);
        if (obj) {
          const st = String(obj.state).toLowerCase();
          if (st === 'off' || st === 'disconnected' || BAD.includes(st)) return { down: true, warn: false, st: 'bad', reason: 'offline' };
          return { down: false, warn: false, st: 'ok', reason: '' };
        }
      }
      return { down: false, warn: false, st: 'ok', reason: '' };
    }

    // -------------------------------------------------- build DOM (exact reference classes)
    _build() {
      const c = this._config;
      this._applyTheme();
      const sortedUnits = (c.units || []).slice().sort((a, b) => b.top - a.top);
      const rackU = c.rack_u || (sortedUnits.length ? sortedUnits[0].top : 24);

      let railsL = '', railsR = '';
      for (let u = rackU; u >= 1; u--) {
        railsL += '<div class="rn">' + uLabel(u) + '</div>';
        railsR += '<div class="rn">' + uLabel(u) + '</div>';
      }

      let unitsHtml = '';
      sortedUnits.forEach((u) => {
        const row = (rackU + 1) - u.top;
        const span = Math.max(1, (u.top - u.bot) + 1);
        const silver = ['switch-24', 'switch-16', 'switch-8', 'nas', 'nvr'].includes(u.kind);
        const d0 = u.devs && u.devs[0];
        const attrs = d0 ? ' data-id="' + esc(d0.id) + '" data-dev="' + esc(d0.id) + '"' : '';
        unitsHtml += '<div class="unit' + (d0 ? ' dev mon' : '') + '"' + attrs + ' style="grid-row:' + row + ' / span ' + span + '">' +
          ears(span, silver) + drawFaceplate(u) + (d0 ? '<i class="dbadge">DOWN</i><i class="ring"></i>' : '') + '</div>';
      });

      const upsRows = (c.ups || []).map((u) => {
        const unitObj = (c.units || []).find((x) => (x.devs || []).some((d) => d.ups_id === u.id));
        const pos = unitObj ? uRange(unitObj) : '';
        return '<div class="ur dev mon" data-id="' + esc(u.id) + '" data-dev="' + esc(u.id) + '"><div class="un"><i class="sdot ok" data-s="udot-' + esc(u.id) + '"></i>' + esc(u.name) + ' <small>' + esc(pos) + '</small></div><div class="us" data-s="st-' + esc(u.id) + '">—</div>' +
          '<div class="ub" style="grid-column:1 / -1">' +
            '<div class="g"><div class="gl"><span>Load</span><b data-s="ld-' + esc(u.id) + '">—</b></div><div class="gt"><div class="gf" data-s="lb-' + esc(u.id) + '"></div></div></div>' +
            '<div class="g"><div class="gl"><span>Battery</span><b data-s="bt-' + esc(u.id) + '">—</b></div><div class="gt"><div class="gf bat" data-s="bb-' + esc(u.id) + '"></div></div></div>' +
          '</div></div>';
      }).join('');

      let legend = '';
      sortedUnits.forEach((u) => {
        const lab = u.top === u.bot ? uLabel(u.top) : uLabel(u.top) + '–' + uLabel(u.bot);
        const d0 = u.devs && u.devs[0];
        const isGap = u.kind === 'open';
        if (d0) {
          legend += '<div class="lu">' + lab + '</div><div class="ld dev mon" data-id="' + esc(d0.id) + '" data-dev="' + esc(d0.id) + '"><b>' + esc(d0.name) + '</b><span>' + esc(d0.sub || '') + '</span><i class="dtag">DOWN</i></div>';
        } else if (u.kind !== 'cable-mgmt') {
          legend += '<div class="lu">' + lab + '</div><div class="ld' + (isGap ? ' gap' : '') + '"><b>' + esc(u.label || u.kind) + '</b></div>';
        }
      });

      this.shadowRoot.innerHTML = '<style>' + CSS + '</style>' +
        '<div class="root anim' + (c.show_labels === false ? ' nolbl' : '') + '">' +
          '<div class="hdr"><div class="hic"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M7 7h10M7 11h10M7 15h10"/><circle cx="15.5" cy="7" r=".6" fill="currentColor"/></svg></div>' +
            '<div class="tt"><h2>' + esc(c.title) + '</h2><div class="hs">' + esc(c.subtitle || '') + '</div></div><div class="sp"></div>' +
            '<div class="chips">' +
              (c.power && c.power.watts_entity ? '<div class="chip"><b data-s="hdrw">—</b><span>Rack</span></div>' : '') +
              '<div class="chip ok" data-s="health"><i class="dot"></i><span data-s="healthtxt">All Monitored Online</span></div>' +
            '</div></div>' +
          '<div class="alert" role="alert"><span class="ai">!</span><span class="at" data-s="alerttxt"></span><span class="ad" data-s="alertsub"></span></div>' +
          '<div class="body">' +
            '<div class="rackwrap"><div class="rack"><div class="frame" style="--rack-u:' + rackU + '"><div class="rail l">' + railsL + '</div>' +
              '<div class="bays" style="--rack-u:' + rackU + '">' + unitsHtml + '</div><div class="rail r">' + railsR + '</div><div class="prail"><i></i></div></div>' +
              '<div class="base"></div><div class="feet"><i></i><i></i></div></div></div>' +
            '<div class="side">' +
              (c.power && c.power.watts_entity ? '<div class="panel"><h3>' + esc(c.power.label || 'Rack power') + ' <span>Live telemetry</span></h3><div class="rp"><span class="big" data-s="pw2">—</span><span class="wu">W</span><span class="rt" data-s="pwr"></span></div><div class="meter"><i data-s="pwm"></i><div class="ticks"></div></div><div class="mscale"><span>0</span><span>500 W</span><span>1000 W</span><span>1500 W</span></div></div>' : '') +
              (upsRows ? '<div class="panel"><h3>UPS status <span>load · battery</span></h3><div class="ups">' + upsRows + '</div></div>' : '') +
              ((c.switches && c.switches.length) ? '<div class="panel"><h3>Switches <span>Monitored</span></h3><table class="sw"><tr><th>Device</th><th>CPU</th><th>RAM</th><th>Temp</th><th>Up</th></tr>' +
                c.switches.map((s) => '<tr class="srow dev mon" data-id="' + esc(s.id) + '" data-dev="' + esc(s.id) + '"><td class="nm"><i class="sdot ok" data-s="swd-' + esc(s.id) + '"></i>' + esc(s.name) + '</td><td data-s="cpu-' + esc(s.id) + '">—</td><td data-s="mem-' + esc(s.id) + '">—</td><td data-s="tmp-' + esc(s.id) + '">—</td><td data-s="up-' + esc(s.id) + '">—</td></tr>').join('') +
                '</table></div>' : '') +
              (c.show_labels === false ? '' : '<div class="panel"><h3>Rack elevation <span>U' + uLabel(rackU) + ' → U01</span></h3><div class="legend">' + legend + '</div></div>') +
            '</div></div>' +
          '<div class="pop"></div></div>';

      const root = this.shadowRoot.querySelector('.root');
      root.addEventListener('mouseover', (e) => this._onOver(e));
      root.addEventListener('mouseout', (e) => this._onOut(e));
      root.addEventListener('click', (e) => this._onClick(e));
      this._built = true;
    }

    _set(sel, txt) { const el = this.shadowRoot.querySelector('[data-s="' + sel + '"]'); if (el && el.textContent !== txt) el.textContent = txt; }

    _update() {
      if (!this._built) return;
      const sr = this.shadowRoot;
      const c = this._config;

      if (c.power && c.power.watts_entity) {
        const w = this._num(c.power.watts_entity);
        const d = this._num(c.power.daily_kwh_entity);
        const m = this._num(c.power.monthly_kwh_entity);
        this._set('pw2', w == null ? '—' : String(Math.round(w)));
        this._set('hdrw', w == null ? '—' : Math.round(w) + ' W');
        const parts = [];
        if (d != null) parts.push(d.toFixed(1) + ' kWh today');
        if (m != null) parts.push(m.toFixed(0) + ' kWh/mo');
        this._set('pwr', parts.join(' · '));
        const pwm = sr.querySelector('[data-s="pwm"]');
        if (pwm) pwm.style.width = (w == null ? 0 : Math.min(100, (w / 1500) * 100)).toFixed(1) + '%';
      }

      (c.ups || []).forEach((u) => {
        const ent = u.entities || {};
        const st = this._val(ent.status);
        const bt = this._num(ent.battery);
        const ld = this._num(ent.load);
        this._set('st-' + u.id, st || '—');
        this._set('ld-' + u.id, ld == null ? '—' : Math.round(ld) + '%');
        this._set('bt-' + u.id, bt == null ? '—' : Math.round(bt) + '%');
        const lb = sr.querySelector('[data-s="lb-' + window.CSS.escape(u.id) + '"]');
        if (lb) lb.style.width = (ld == null ? 0 : Math.max(0, Math.min(100, ld))) + '%';
        const bb = sr.querySelector('[data-s="bb-' + window.CSS.escape(u.id) + '"]');
        if (bb) bb.style.width = (bt == null ? 0 : Math.max(0, Math.min(100, bt))) + '%';
        const lcd = sr.querySelector('[data-lcd="' + window.CSS.escape(u.id) + '"]');
        if (lcd) {
          const a = lcd.querySelector('[data-lb]'), b = lcd.querySelector('[data-ll]');
          if (a) a.textContent = bt == null ? '—' : Math.round(bt) + '%';
          if (b) b.textContent = ld == null ? '—' : Math.round(ld) + '%';
        }
      });

      (c.switches || []).forEach((s) => {
        const ent = s.entities || {};
        const cpu = this._num(ent.cpu), mem = this._num(ent.mem), tmp = this._num(ent.temp);
        this._set('cpu-' + s.id, cpu == null ? '—' : Math.round(cpu) + '%');
        this._set('mem-' + s.id, mem == null ? '—' : Math.round(mem) + '%');
        this._set('tmp-' + s.id, tmp == null ? '—' : Math.round(tmp) + (this._unit(ent.temp) || '°'));
        this._set('up-' + s.id, this._fmtUptime(ent.uptime));
      });

      const down = [];
      let warns = 0;
      Object.keys(this._devMap).forEach((id) => {
        const h = this._health(id);
        if (h.warn) warns++;
        if (h.down) down.push({ id, name: this._devMap[id].name, reason: h.reason });
        sr.querySelectorAll('[data-dev="' + window.CSS.escape(id) + '"]').forEach((el) => el.classList.toggle('down', !!h.down));
      });
      const alert = sr.querySelector('.alert'), hc = sr.querySelector('[data-s="health"]');
      if (down.length) {
        const at = sr.querySelector('[data-s="alerttxt"]');
        if (at) at.innerHTML = 'DOWN (' + down.length + '): <b>' + esc(down.map((x) => x.name).join(', ')) + '</b>';
        this._set('alertsub', down.map((x) => x.name + ' · ' + uRange(this._devMap[x.id].unit)).join(' · '));
        if (alert) alert.classList.add('show');
        if (hc) hc.style.display = 'none';
      } else {
        if (alert) alert.classList.remove('show');
        if (hc) { hc.style.display = ''; hc.className = 'chip' + (warns ? ' warn' : ' ok'); }
        this._set('healthtxt', warns ? warns + ' need attention' : 'All Monitored Online');
      }
      if (this._hoverEl && this._hoverId) this._fillPop(this._hoverId);
    }

    _target(e) { return e.target && e.target.closest ? e.target.closest('[data-dev]') : null; }
    _onOver(e) {
      const t = this._target(e);
      if (!t || t === this._hoverEl) return;
      this._hoverEl = t;
      const id = t.getAttribute('data-dev');
      this._hoverId = id;
      this.shadowRoot.querySelectorAll('.hl').forEach((el) => el.classList.remove('hl'));
      this.shadowRoot.querySelectorAll('[data-dev="' + window.CSS.escape(id) + '"]').forEach((el) => el.classList.add('hl'));
      window.dispatchEvent(new CustomEvent(XEVENT, { detail: { deviceId: id, source: CARD_TAG, click: false } }));
      this._fillPop(id);
      const pop = this.shadowRoot.querySelector('.pop');
      if (pop && pop.innerHTML) { pop.classList.add('show'); this._positionPop(t); }
    }
    _onOut(e) {
      if (!this._hoverEl) return;
      if (e.relatedTarget && this._hoverEl.contains(e.relatedTarget)) return;
      this._hoverEl = null; this._hoverId = null;
      this.shadowRoot.querySelectorAll('.hl').forEach((el) => el.classList.remove('hl'));
      window.dispatchEvent(new CustomEvent(XEVENT, { detail: { deviceId: null, source: CARD_TAG, click: false } }));
      const pop = this.shadowRoot.querySelector('.pop');
      if (pop) pop.classList.remove('show');
    }
    _onClick(e) {
      const t = this._target(e);
      if (!t) return;
      const id = t.getAttribute('data-dev');
      window.dispatchEvent(new CustomEvent(XEVENT, { detail: { deviceId: id, source: CARD_TAG, click: true } }));
      const d = this._devMap[id];
      let eid = d && d.ping_entity;
      if (!eid && d && d.sw_id && this._swMap[d.sw_id]) { const se = this._swMap[d.sw_id].entities || {}; eid = se.state || se.cpu || se.uptime; }
      if (!eid && d && d.ups_id && this._upsMap[d.ups_id]) { const ue = this._upsMap[d.ups_id].entities || {}; eid = ue.status || ue.load || ue.battery; }
      if (eid && this._st(eid)) this.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId: eid } }));
    }
    _externalHighlight(e) {
      const d = e.detail || {};
      if (d.source === CARD_TAG || !this._built) return;
      this.shadowRoot.querySelectorAll('.xh').forEach((el) => el.classList.remove('xh'));
      if (!d.deviceId) return;
      this.shadowRoot.querySelectorAll('[data-dev="' + window.CSS.escape(String(d.deviceId)) + '"]').forEach((el) => el.classList.add('xh'));
    }

    _fillPop(id) {
      const pop = this.shadowRoot.querySelector('.pop'), d = this._devMap[id];
      if (!pop || !d) return;
      const h = this._health(id);
      const row = (k, v) => '<div class="r"><span>' + esc(k) + '</span><b>' + esc(v) + '</b></div>';
      let rows = row('Rack Position', uRange(d.unit));
      if (d.model) rows += row('Model', d.model);
      if (d.ip) rows += row('IP Address', d.ip);
      if (d.vlan) rows += row('VLAN', d.vlan);
      if (d.role) rows += row('Role', d.role);
      if (d.sw_id && this._swMap[d.sw_id]) {
        const se = this._swMap[d.sw_id].entities || {};
        const cpu = this._num(se.cpu), mem = this._num(se.mem), tmp = this._num(se.temp);
        if (cpu != null) rows += row('CPU', Math.round(cpu) + '%');
        if (mem != null) rows += row('Memory', Math.round(mem) + '%');
        if (tmp != null) rows += row('Temperature', Math.round(tmp) + (this._unit(se.temp) || '°'));
      }
      if (d.ups_id && this._upsMap[d.ups_id]) {
        const ue = this._upsMap[d.ups_id].entities || {};
        const st = this._val(ue.status), bt = this._num(ue.battery), ld = this._num(ue.load), rt = this._num(ue.runtime);
        if (st) rows += row('UPS Status', st);
        if (bt != null) rows += row('Battery', Math.round(bt) + '%');
        if (ld != null) rows += row('Load', Math.round(ld) + '%');
        if (rt != null) rows += row('Runtime', this._fmtDur(rt));
      }
      pop.innerHTML = '<div class="ph"><div><div class="pn">' + esc(d.name) + '</div><div class="pm">' + esc(d.sub || '') + '</div></div><span class="pst ' + h.st + '">' + (h.down ? 'DOWN' : 'ONLINE') + '</span></div><div class="rows">' + rows + '</div>';
    }

    _positionPop(t) {
      const pop = this.shadowRoot.querySelector('.pop'), root = this.shadowRoot.querySelector('.root');
      if (!pop || !root) return;
      const rb = root.getBoundingClientRect(), b = t.getBoundingClientRect();
      const pw = pop.offsetWidth, ph = pop.offsetHeight, RW = root.offsetWidth, RH = root.offsetHeight, pad = 10;
      let left = b.right - rb.left + 12;
      if (left + pw > RW - pad) left = b.left - rb.left - pw - 12;
      left = Math.max(pad, Math.min(RW - pad - pw, left));
      let top = Math.max(pad, Math.min(RH - pad - ph, b.top - rb.top));
      pop.style.left = Math.round(left) + 'px';
      pop.style.top = Math.round(top) + 'px';
    }
  }

  // ---------------------------------------------------------------- Visual Card Editor
  const EDITOR_CSS = `
    :host { display: block; font-family: Roboto, system-ui, -apple-system, sans-serif; color: var(--primary-text-color, #e5e7eb); }
    * { box-sizing: border-box; }
    .ed { background: var(--card-background-color, #111827); border-radius: 10px; border: 1px solid var(--divider-color, rgba(148,163,184,.2)); overflow: hidden; }
    .tabs { display: flex; gap: 4px; padding: 8px 10px 0; background: var(--secondary-background-color, #1b2435); border-bottom: 1px solid var(--divider-color, rgba(148,163,184,.2)); overflow-x: auto; }
    .tab { border: none; background: transparent; color: var(--secondary-text-color, #9aa8bd); padding: 8px 14px; font-size: 13px; font-weight: 600; cursor: pointer; border-bottom: 2px solid transparent; border-radius: 6px 6px 0 0; white-space: nowrap; }
    .tab.active { color: #22d3ee; border-bottom-color: #22d3ee; background: rgba(34,211,238,.08); }
    .body { padding: 14px; display: flex; flex-direction: column; gap: 12px; }
    .sec-h { display: flex; align-items: center; justify-content: space-between; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .7px; color: #22d3ee; margin-top: 4px; }
    .grid2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    .grid3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
    .fld { display: flex; flex-direction: column; gap: 4px; }
    .fld label { font-size: 11px; font-weight: 600; color: var(--secondary-text-color, #9aa8bd); }
    .fld input, .fld select { width: 100%; padding: 7px 9px; border-radius: 6px; border: 1px solid var(--divider-color, rgba(148,163,184,.25)); background: var(--secondary-background-color, #1b2435); color: var(--primary-text-color, #e5e7eb); font-size: 13px; }
    .item { background: var(--secondary-background-color, rgba(27,36,53,.75)); border: 1px solid var(--divider-color, rgba(148,163,184,.18)); border-radius: 8px; padding: 10px; display: flex; flex-direction: column; gap: 8px; }
    .item-h { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .item-t { font-size: 13px; font-weight: 700; }
    .btns { display: flex; gap: 4px; }
    .btn { border: 1px solid rgba(148,163,184,.25); background: rgba(30,41,59,.9); color: #e5e7eb; border-radius: 6px; padding: 4px 8px; font-size: 11px; font-weight: 600; cursor: pointer; }
    .btn:hover { border-color: #22d3ee; color: #22d3ee; }
    .btn.add { background: rgba(34,211,238,.14); border-color: rgba(34,211,238,.45); color: #22d3ee; padding: 5px 10px; }
    .btn.del { color: #f87171; border-color: rgba(248,113,113,.35); }
    .chk { display: flex; align-items: center; gap: 8px; font-size: 13px; padding-top: 8px; }
    .picker-slot { min-height: 36px; }
    @media (max-width: 600px) { .grid2, .grid3 { grid-template-columns: 1fr; } }
  `;

  const UNIT_KINDS = ['router', 'nas', 'nvr', 'server-1u', 'server-2u', 'server-3u', 'switch-24', 'switch-16', 'switch-8', 'pdu', 'ups-1u', 'ups-2u', 'battery-2u', 'shelf', 'cable-mgmt', 'open'];

  class ServerRackCardEditor extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this._tab = 'general';
      this._config = createDefaultConfig();
    }

    setConfig(config) {
      this._config = mergeConfig(config);
      this._render();
    }

    set hass(hass) {
      this._hass = hass;
      if (!this.shadowRoot.innerHTML) this._render();
      else this._syncPickers();
    }
    get hass() { return this._hass; }

    _fire() {
      this.dispatchEvent(new CustomEvent('config-changed', {
        detail: { config: deepClone(this._config) },
        bubbles: true,
        composed: true,
      }));
    }

    _mountPicker(slot, value, domains, onChange) {
      slot.innerHTML = '';
      if (customElements.get('ha-entity-picker')) {
        const p = document.createElement('ha-entity-picker');
        p.hass = this._hass;
        p.value = value || '';
        if (domains && domains.length) p.includeDomains = domains;
        p.allowCustomEntity = true;
        p.addEventListener('value-changed', (e) => onChange(e.detail.value || ''));
        slot.appendChild(p);
      } else {
        const listId = 'rdl-' + (domains ? domains.join('-') : 'all');
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.value = value || '';
        inp.placeholder = domains && domains.length ? domains[0] + '.entity_id' : 'sensor.entity_id';
        inp.setAttribute('list', listId);
        inp.addEventListener('change', () => onChange(inp.value.trim()));
        slot.appendChild(inp);
      }
    }

    _syncPickers() {
      if (!this._hass) return;
      this.shadowRoot.querySelectorAll('ha-entity-picker').forEach((p) => { p.hass = this._hass; });
      const dlWrap = this.shadowRoot.querySelector('#datalists');
      if (dlWrap && this._hass.states) {
        const ids = Object.keys(this._hass.states).sort();
        const mk = (id, doms) => '<datalist id="' + id + '">' + ids.filter((e) => !doms || doms.includes(e.split('.')[0])).map((e) => '<option value="' + esc(e) + '"></option>').join('') + '</datalist>';
        dlWrap.innerHTML = mk('rdl-all', null) + mk('rdl-sensor', ['sensor']) + mk('rdl-binary_sensor', ['binary_sensor']);
      }
    }

    _move(arr, idx, dir) {
      const n = idx + dir;
      if (n < 0 || n >= arr.length) return;
      const tmp = arr[idx]; arr[idx] = arr[n]; arr[n] = tmp;
      this._fire(); this._render();
    }

    _render() {
      const c = this._config;
      const tabs = [
        ['general', 'General & Power'],
        ['monitors', 'UPS & Switches'],
        ['units', 'Rack Units'],
      ];
      let body = '';

      if (this._tab === 'general') {
        body = '<div class="sec-h"><span>Rack Settings</span></div>' +
          '<div class="grid3">' +
            '<div class="fld"><label>Title</label><input data-path="title" value="' + esc(c.title) + '"/></div>' +
            '<div class="fld"><label>Subtitle</label><input data-path="subtitle" value="' + esc(c.subtitle) + '"/></div>' +
            '<div class="fld"><label>Total Rack Height (U)</label><input type="number" min="4" max="48" data-num="1" data-path="rack_u" value="' + esc(c.rack_u) + '"/></div>' +
            '<div class="fld"><label>Theme</label><select data-path="theme"><option value="dark"' + (c.theme === 'dark' ? ' selected' : '') + '>Dark</option><option value="light"' + (c.theme === 'light' ? ' selected' : '') + '>Light</option><option value="auto"' + (c.theme === 'auto' ? ' selected' : '') + '>Auto</option></select></div>' +
            '<label class="chk"><input type="checkbox" data-bool="1" data-path="animate"' + (c.animate !== false ? ' checked' : '') + '/> LED & power animations</label>' +
            '<label class="chk"><input type="checkbox" data-bool="1" data-path="show_labels"' + (c.show_labels !== false ? ' checked' : '') + '/> Show faceplate labels</label>' +
          '</div>' +
          '<div class="sec-h"><span>Rack Power Monitoring</span></div>' +
          '<div class="item"><div class="grid2">' +
            '<div class="fld"><label>Power Card Label</label><input data-path="power.label" value="' + esc(c.power.label || '') + '"/></div>' +
            '<div class="fld"><label>Live Watts Entity</label><div class="picker-slot" data-pick="power.watts_entity" data-dom="sensor"></div></div>' +
            '<div class="fld"><label>Daily Energy (kWh) Entity</label><div class="picker-slot" data-pick="power.daily_kwh_entity" data-dom="sensor"></div></div>' +
            '<div class="fld"><label>Monthly Energy (kWh) Entity</label><div class="picker-slot" data-pick="power.monthly_kwh_entity" data-dom="sensor"></div></div>' +
          '</div></div>';
      } else if (this._tab === 'monitors') {
        body = '<div class="sec-h"><span>UPS Monitors (' + c.ups.length + ')</span><button class="btn add" data-add="ups">+ Add UPS</button></div>' +
          c.ups.map((u, i) => '<div class="item">' +
            '<div class="item-h"><span class="item-t">' + esc(u.name || u.id) + '</span><div class="btns">' +
              '<button class="btn del" data-del="ups:' + i + '">Remove</button></div></div>' +
            '<div class="grid3">' +
              '<div class="fld"><label>ID</label><input data-path="ups.' + i + '.id" value="' + esc(u.id) + '"/></div>' +
              '<div class="fld"><label>Name</label><input data-path="ups.' + i + '.name" value="' + esc(u.name) + '"/></div>' +
              '<div class="fld"><label>Status Entity</label><div class="picker-slot" data-pick="ups.' + i + '.entities.status" data-dom="sensor"></div></div>' +
              '<div class="fld"><label>Load (%) Entity</label><div class="picker-slot" data-pick="ups.' + i + '.entities.load" data-dom="sensor"></div></div>' +
              '<div class="fld"><label>Battery (%) Entity</label><div class="picker-slot" data-pick="ups.' + i + '.entities.battery" data-dom="sensor"></div></div>' +
              '<div class="fld"><label>Runtime (s) Entity</label><div class="picker-slot" data-pick="ups.' + i + '.entities.runtime" data-dom="sensor"></div></div>' +
            '</div></div>').join('') +
          '<div class="sec-h"><span>Monitored Switches (' + c.switches.length + ')</span><button class="btn add" data-add="sw">+ Add Switch</button></div>' +
          c.switches.map((s, i) => '<div class="item">' +
            '<div class="item-h"><span class="item-t">' + esc(s.name || s.id) + '</span><div class="btns">' +
              '<button class="btn" data-mv="switches:' + i + ':-1">▲</button><button class="btn" data-mv="switches:' + i + ':1">▼</button>' +
              '<button class="btn del" data-del="switches:' + i + '">Remove</button></div></div>' +
            '<div class="grid3">' +
              '<div class="fld"><label>ID (matches topology)</label><input data-path="switches.' + i + '.id" value="' + esc(s.id) + '"/></div>' +
              '<div class="fld"><label>Name</label><input data-path="switches.' + i + '.name" value="' + esc(s.name) + '"/></div>' +
              '<div class="fld"><label>U Label</label><input data-path="switches.' + i + '.u_label" value="' + esc(s.u_label || '') + '"/></div>' +
              '<div class="fld"><label>CPU Entity</label><div class="picker-slot" data-pick="switches.' + i + '.entities.cpu" data-dom="sensor"></div></div>' +
              '<div class="fld"><label>Memory Entity</label><div class="picker-slot" data-pick="switches.' + i + '.entities.mem" data-dom="sensor"></div></div>' +
              '<div class="fld"><label>Temp Entity</label><div class="picker-slot" data-pick="switches.' + i + '.entities.temp" data-dom="sensor"></div></div>' +
            '</div></div>').join('');
      } else if (this._tab === 'units') {
        body = '<div class="sec-h"><span>Rack Elevation Units (' + c.units.length + ')</span><button class="btn add" data-add="unit">+ Add Unit</button></div>' +
          c.units.map((u, i) => {
            const dev = (u.devs && u.devs[0]) || null;
            return '<div class="item">' +
              '<div class="item-h"><span class="item-t">' + uRange(u) + ' · ' + esc(u.label || u.kind) + '</span><div class="btns">' +
                '<button class="btn" data-mv="units:' + i + ':-1">▲</button><button class="btn" data-mv="units:' + i + ':1">▼</button>' +
                '<button class="btn del" data-del="units:' + i + '">Remove</button></div></div>' +
              '<div class="grid3">' +
                '<div class="fld"><label>Top U</label><input type="number" data-num="1" data-path="units.' + i + '.top" value="' + esc(u.top) + '"/></div>' +
                '<div class="fld"><label>Bottom U</label><input type="number" data-num="1" data-path="units.' + i + '.bot" value="' + esc(u.bot) + '"/></div>' +
                '<div class="fld"><label>Faceplate Kind</label><select data-path="units.' + i + '.kind">' + UNIT_KINDS.map((k) => '<option value="' + k + '"' + (u.kind === k ? ' selected' : '') + '>' + k + '</option>').join('') + '</select></div>' +
                '<div class="fld"><label>Label</label><input data-path="units.' + i + '.label" value="' + esc(u.label || '') + '"/></div>' +
                (dev ? '<div class="fld"><label>Device IP</label><input data-path="units.' + i + '.devs.0.ip" value="' + esc(dev.ip || '') + '"/></div>' : '<div></div>') +
                (dev ? '<div class="fld"><label>Ping Binary Sensor</label><div class="picker-slot" data-pick="units.' + i + '.devs.0.ping_entity" data-dom="binary_sensor"></div></div>' : '<div></div>') +
              '</div></div>';
          }).join('');
      }

      this.shadowRoot.innerHTML = '<style>' + EDITOR_CSS + '</style><div id="datalists"></div>' +
        '<div class="ed">' +
          '<div class="tabs">' + tabs.map(([k, l]) => '<button class="tab' + (this._tab === k ? ' active' : '') + '" data-tab="' + k + '">' + l + '</button>').join('') + '</div>' +
          '<div class="body">' + body + '</div>' +
        '</div>';

      this.shadowRoot.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { this._tab = b.getAttribute('data-tab'); this._render(); }));

      const setByPath = (path, val) => {
        const parts = path.split('.');
        let obj = this._config;
        for (let i = 0; i < parts.length - 1; i++) {
          const p = parts[i];
          if (obj[p] == null) obj[p] = {};
          obj = obj[p];
        }
        obj[parts[parts.length - 1]] = val;
        this._fire();
      };
      const getByPath = (path) => path.split('.').reduce((o, p) => (o && o[p] !== undefined ? o[p] : ''), this._config);

      this.shadowRoot.querySelectorAll('[data-path]').forEach((el) => {
        el.addEventListener('change', () => {
          const path = el.getAttribute('data-path');
          if (el.getAttribute('data-bool')) setByPath(path, !!el.checked);
          else if (el.getAttribute('data-num')) setByPath(path, Number(el.value));
          else setByPath(path, el.value);
        });
      });

      this.shadowRoot.querySelectorAll('[data-pick]').forEach((slot) => {
        const path = slot.getAttribute('data-pick');
        const doms = (slot.getAttribute('data-dom') || '').split(',').filter(Boolean);
        this._mountPicker(slot, getByPath(path), doms, (v) => setByPath(path, v));
      });

      this.shadowRoot.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => {
        const kind = b.getAttribute('data-add');
        if (kind === 'ups') this._config.ups.push({ id: 'ups-' + (this._config.ups.length + 1), name: 'New UPS', entities: {} });
        else if (kind === 'sw') this._config.switches.push({ id: 'sw-' + (this._config.switches.length + 1), name: 'New Switch', u_label: 'U10', entities: {} });
        else if (kind === 'unit') this._config.units.push({ top: 1, bot: 1, kind: 'server-1u', label: 'New Server', devs: [{ id: 'srv-' + (this._config.units.length + 1), name: 'New Server', sub: '1U Node', ip: '192.168.20.50', ping_entity: '' }] });
        this._fire(); this._render();
      }));
      this.shadowRoot.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
        const [arrName, idx] = b.getAttribute('data-del').split(':');
        this._config[arrName].splice(Number(idx), 1);
        this._fire(); this._render();
      }));
      this.shadowRoot.querySelectorAll('[data-mv]').forEach((b) => b.addEventListener('click', () => {
        const [arrName, idx, dir] = b.getAttribute('data-mv').split(':');
        this._move(this._config[arrName], Number(idx), Number(dir));
      }));

      this._syncPickers();
    }
  }

  if (!customElements.get(CARD_TAG)) customElements.define(CARD_TAG, ServerRackCard);
  if (!customElements.get(EDITOR_TAG)) customElements.define(EDITOR_TAG, ServerRackCardEditor);
  window.customCards = window.customCards || [];
  if (!window.customCards.some((c) => c.type === CARD_TAG)) {
    window.customCards.push({
      type: CARD_TAG,
      name: 'Server Rack Card',
      description: 'Interactive server rack elevation with realistic faceplates, live UPS/power/switch telemetry & visual editor',
      preview: true,
    });
  }
  console.info('%c SERVER-RACK-CARD %c v' + VERSION + ' (Community) ', 'background:#0e7490;color:#fff;border-radius:3px 0 0 3px', 'background:#1f2937;color:#fff;border-radius:0 3px 3px 0');
})();
