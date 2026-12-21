"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import BrandMark from "./BrandMark";

export default function HomeHero() {
  const art = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const context = gsap.context(() => {
        gsap.from(".glass-window", { y: 18, opacity: 0, duration: 0.9, ease: "power3.out" });
        gsap.fromTo(".glass-spark", { opacity: 0, scale: 0.5 }, {
          opacity: 1, scale: 1, transformOrigin: "center", stagger: 0.12, duration: 0.7, delay: 0.35,
        });
        gsap.to(".glass-light", { opacity: 0.35, duration: 3, yoyo: true, repeat: -1, ease: "sine.inOut" });
      }, art);
      return () => context.revert();
    });
    return () => media.revert();
  }, []);

  return <section className="home-hero">
    <div className="hero-copy">
      <p className="hero-brand"><BrandMark size={36} /> Church Friendlies</p>
      <h1>Play the Word together.</h1>
      <p className="hero-description">A quick Bible quiz. A friendly challenge. A way to play for your church.</p>
    </div>
    <svg ref={art} className="hero-art" viewBox="0 0 300 290" aria-hidden="true">
      <defs>
        <linearGradient id="glass-frame" x2="1" y2="1"><stop stopColor="#f4c783"/><stop offset=".5" stopColor="#b77d66"/><stop offset="1" stopColor="#ffe2a4"/></linearGradient>
        <linearGradient id="glass-blue" x2=".8" y2="1"><stop stopColor="#69c9c0"/><stop offset=".48" stopColor="#4474a5"/><stop offset="1" stopColor="#573d87"/></linearGradient>
        <linearGradient id="glass-gold" x2="1" y2="1"><stop stopColor="#fff1b3"/><stop offset="1" stopColor="#de875a"/></linearGradient>
        <radialGradient id="glass-halo"><stop stopColor="#e9a86c" stopOpacity=".55"/><stop offset="1" stopColor="#e9a86c" stopOpacity="0"/></radialGradient>
        <clipPath id="glass-clip"><path d="M60 254V119C60 69 94 30 150 9c56 21 90 60 90 110v135Z"/></clipPath>
      </defs>
      <circle className="glass-light" cx="150" cy="136" r="143" fill="url(#glass-halo)"/>
      <g className="glass-window">
        <path d="M55 259V119C55 66 93 25 150 4c57 21 95 62 95 115v140Z" fill="#251d38" stroke="url(#glass-frame)" strokeWidth="5"/>
        <g clipPath="url(#glass-clip)" stroke="#302544" strokeWidth="3" strokeLinejoin="round">
          <path d="M60 9h180v245H60z" fill="url(#glass-blue)"/>
          <path d="M150 129 60 45l17 75z" fill="#6bbfbb"/>
          <path d="m150 129-73-9-17 66z" fill="#397e98"/>
          <path d="m150 129-90 57 30 68z" fill="#66549c"/>
          <path d="m150 129 90-84-17 75z" fill="#58aab0"/>
          <path d="m150 129 73-9 17 66z" fill="#456e9c"/>
          <path d="m150 129 90 57-30 68z" fill="#885b9c"/>
          <path d="m150 129-42-98 42-22 42 22z" fill="#e2a574"/>
          <path d="m150 129-42-98-31 39z" fill="#bd7082"/>
          <path d="m150 129 42-98 31 39z" fill="#af7396"/>
          <path d="m150 129-25 125h50z" fill="#b97786"/>
          <circle cx="150" cy="121" r="38" fill="url(#glass-gold)"/>
          <circle cx="150" cy="121" r="27" fill="#e7a269"/>
          <path d="M150 96c-4 14-11 21-24 25 13 4 20 11 24 25 4-14 11-21 24-25-13-4-20-11-24-25Z" fill="#fff0ac"/>
          <path d="M82 202q32-13 68 10 36-23 68-10v32q-34-11-68 10-34-21-68-10Z" fill="#d78e68"/>
          <path d="M88 195q32-10 62 13 30-23 62-13v32q-32-9-62 13-30-22-62-13Z" fill="url(#glass-gold)"/>
          <path d="M150 208v32m-54-35q25-4 46 12m62-12q-25-4-46 12" fill="none" strokeWidth="2"/>
        </g>
        <path d="M60 254V119C60 69 94 30 150 9c56 21 90 60 90 110v135Z" fill="none" stroke="url(#glass-frame)" strokeWidth="3"/>
        <path d="M49 262h202" stroke="url(#glass-frame)" strokeWidth="4" strokeLinecap="round"/>
      </g>
      <g fill="#f5cf91">
        <path className="glass-spark" d="m35 79 3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/>
        <path className="glass-spark" d="m263 141 2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>
        <path className="glass-spark" d="m28 199 2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>
      </g>
    </svg>
  </section>;
}
