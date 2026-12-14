"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MAX_PLANES, STONES } from "./cuts";
import { FRAGMENT, VERTEX } from "./shader";

const CHOICES = [
  { key: "sapphire", name: "Neelam", local: "नीलम", stone: "Blue sapphire", href: "/shop/precious-gemstones/blue-sapphire", still: "/products/blue-sapphire-cushion-310-2.webp" },
  { key: "emerald", name: "Panna", local: "पन्ना", stone: "Emerald", href: "/shop/precious-gemstones/emerald", still: "/products/emerald-octagon-340-2.webp" },
  { key: "ruby", name: "Manik", local: "माणिक", stone: "Ruby", href: "/shop/precious-gemstones/ruby", still: "/products/ruby-oval-205-2.webp" },
  { key: "ysapphire", name: "Pukhraj", local: "पुखराज", stone: "Yellow sapphire", href: "/shop/precious-gemstones/yellow-sapphire", still: "/products/yellow-sapphire-oval-405-2.webp" },
];

const REST = 0.95; // how far the stone leans towards the viewer, in radians
type Engine = { show: (key: string) => void; stop: () => void };

function start(canvas: HTMLCanvasElement, first: string, ready: () => void): Engine | null {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(prog);

  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  let frame = 0, visible = true, linked = false, dead = false;
  let spin = 0.5, tilt = REST, spinV = 0, tiltV = 0, drag: { x: number; y: number } | null = null;
  let wanted = first, current = "", swap = 1; // swap: 0 hidden, 1 shown
  let quality = 1, samples = 2, slow = 0, last = 0;
  const u = (n: string) => gl.getUniformLocation(prog, n);
  let loc: Record<string, WebGLUniformLocation | null> = {};

  const load = (key: string) => {
    const s = STONES[key]();
    const flat = new Float32Array(MAX_PLANES * 4);
    s.planes.forEach((p, i) => flat.set(p, i * 4));
    gl.uniform4fv(loc.uP, flat);
    gl.uniform1i(loc.uN, s.planes.length);
    gl.uniform3fv(loc.uAbsorb, s.absorb);
    gl.uniform1f(loc.uIor, s.ior);
    gl.uniform1f(loc.uSpread, s.spread);
    current = key;
  };

  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2) * quality;
    const w = Math.max(2, Math.round(canvas.clientWidth * dpr)), h = Math.max(2, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  };

  const draw = (now: number) => {
    frame = 0;
    if (dead) return;
    if (!linked) {
      if (parallel && !gl.getProgramParameter(prog, parallel.COMPLETION_STATUS_KHR)) return queue();
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn("Gem shader:", gl.getProgramInfoLog(prog)); dead = true; return; }
      linked = true;
      gl.useProgram(prog);
      loc = Object.fromEntries(["uP", "uN", "uAbsorb", "uIor", "uSpread", "uRes", "uRot", "uScale", "uSamples"].map((n) => [n, u(n)]));
      load(wanted);
      requestAnimationFrame(ready);
    }
    const gap = last ? now - last : 16;
    const dt = Math.min(0.05, gap / 1000);
    last = now;
    // Step down sharpness when a device cannot keep up.
    if (!calm && gap < 400) {
      slow = gap > 30 ? slow + 1 : Math.max(0, slow - 0.25);
      if (slow > 14) { slow = 0; if (samples > 1) samples = 1; else if (quality > 0.45) quality *= 0.8; }
    }
    if (current !== wanted) {
      swap = calm ? 0 : Math.max(0, swap - dt * 4.5);
      if (swap === 0) load(wanted);
    } else if (swap < 1) swap = calm ? 1 : Math.min(1, swap + dt * 2.6);

    if (!drag) {
      spinV += ((calm ? 0 : 0.28) - spinV) * Math.min(1, dt * 1.6);
      tiltV += ((REST - tilt) * 1.2 - tiltV) * Math.min(1, dt * 3);
    }
    spin += spinV * dt + (1 - swap) * dt * 5;
    tilt = Math.max(-0.3, Math.min(1.55, tilt + tiltV * dt));
    const sway = calm ? 0 : Math.sin(now / 2600) * 0.07;

    // Camera to stone space. The stone's z axis leans towards the viewer by "tilt".
    const a = tilt + sway, ca = Math.cos(a), sa = Math.sin(a), cs = Math.cos(spin), ss = Math.sin(spin);
    // rows of Rz(spin) * Rx(a - 90deg); stored by column for GLSL
    const R = [[cs, -ss * sa, ss * ca], [ss, cs * sa, -cs * ca], [0, ca, sa]];
    const ease = swap * swap * (3 - 2 * swap);
    size();
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(loc.uRes, canvas.width, canvas.height);
    gl.uniformMatrix3fv(loc.uRot, false, [R[0][0], R[1][0], R[2][0], R[0][1], R[1][1], R[2][1], R[0][2], R[1][2], R[2][2]]);
    gl.uniform1f(loc.uScale, 0.0001 + 1.6 * ease);
    gl.uniform1i(loc.uSamples, calm ? 4 : samples);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!calm || drag || swap < 1 || current !== wanted || Math.abs(spinV) > 0.01 || Math.abs(tiltV) > 0.01) queue();
  };
  const queue = () => { if (!frame && visible && !dead && !document.hidden) frame = requestAnimationFrame(draw); };
  const wake = () => { last = 0; queue(); };

  const down = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); queue(); };
  const move = (e: PointerEvent) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag = { x: e.clientX, y: e.clientY };
    spin += dx * 0.009; tilt = Math.max(-0.3, Math.min(1.55, tilt + dy * 0.006));
    spinV = Math.max(-6, Math.min(6, dx * 0.4)); tiltV = 0;
    queue();
  };
  const up = () => { drag = null; queue(); };
  const lost = (e: Event) => { e.preventDefault(); dead = true; };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("webglcontextlost", lost);
  document.addEventListener("visibilitychange", wake);
  const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); });
  seen.observe(canvas);
  const resized = new ResizeObserver(wake);
  resized.observe(canvas);
  queue();

  return {
    show: (key) => { wanted = key; wake(); },
    stop: () => {
      dead = true;
      cancelAnimationFrame(frame);
      seen.disconnect();
      resized.disconnect();
      document.removeEventListener("visibilitychange", wake);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("webglcontextlost", lost);
      gl.deleteProgram(prog);
    },
  };
}

export function HeroGem() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const [live, setLive] = useState(false);
  const [on, setOn] = useState(CHOICES[0]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    engine.current = start(el, CHOICES[0].key, () => setLive(true));
    return () => { engine.current?.stop(); engine.current = null; };
  }, []);

  return (
    <div className="relative">
      <div className="relative mx-auto aspect-square w-full max-w-[44rem]">
        {/* A still picture until the live stone is ready, or where WebGL is not available. */}
        <Image src={on.still} alt={`${on.stone}, shown on navy`} fill priority sizes="(min-width: 1024px) 44rem, 92vw" className={`object-cover transition-opacity duration-700 [mask-image:radial-gradient(closest-side,#000_62%,transparent_96%)] ${live ? "opacity-0" : ""}`} />
        <canvas ref={canvas} role="img" aria-label={`A turning ${on.stone.toLowerCase()}. Drag to rotate it.`} className={`absolute inset-0 size-full cursor-grab touch-pan-y transition-opacity duration-700 active:cursor-grabbing ${live ? "" : "opacity-0"}`} />
      </div>
      <div className="relative mx-auto -mt-3 flex max-w-[34rem] flex-col items-center gap-3 lg:-mt-12">
        <div role="radiogroup" aria-label="Choose a stone to see" className="grid w-full grid-cols-4">
          {CHOICES.map((c) => {
            const active = c.key === on.key;
            return (
              <button
                key={c.key} type="button" role="radio" aria-checked={active} aria-label={`${c.name}, ${c.stone}`}
                onClick={() => { setOn(c); engine.current?.show(c.key); }}
                className={`flex flex-col items-center gap-0.5 border-t pt-3 pb-2 transition-colors duration-300 ${active ? "border-champagne text-white" : "border-white/20 text-mist hover:border-white/50 hover:text-white"}`}
              >
                <span lang="hi" className="font-display text-xl leading-tight md:text-2xl">{c.local}</span>
                <span className="text-[0.95rem] leading-tight">{c.name}</span>
              </button>
            );
          })}
        </div>
        <Link href={on.href} className="link text-mist hover:text-white">Shop {on.stone.toLowerCase()}</Link>
      </div>
    </div>
  );
}
