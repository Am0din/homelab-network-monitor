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
