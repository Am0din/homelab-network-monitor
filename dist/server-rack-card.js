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
