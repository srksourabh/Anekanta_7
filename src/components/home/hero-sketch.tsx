"use client";

import { Sketch } from "@/components/ui/generative-geometry";

export function HeroSketch() {
  return (
    <div className="w-[280px] h-[280px] sm:w-[320px] sm:h-[320px] md:w-[360px] md:h-[360px] lg:w-[400px] lg:h-[400px]">
      <Sketch className="w-full h-full cursor-pointer" />
    </div>
  );
}
