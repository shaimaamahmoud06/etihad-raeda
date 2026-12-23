/* eslint-disable @next/next/no-img-element -- the WebP sizes are made ahead of time by
   scripts/project-photos.mjs, so the image optimiser is not used here. */
import { PHOTO_WIDTH } from "@/content/pages/projects";
import type { ProjectPhoto } from "@/lib/projects/types";
import "./projects.css";

/* One project photo, filling its parent (which sets the aspect ratio, so nothing jumps while it loads).
   size "sm": the 900 px file only (grids, galleries). "both": a srcset that lets big screens take
   the 2048 px file (the large covers, the gallery's opening photo, its panoramas). */
export function ProjectImage({
  photo,
  alt,
  size = "sm",
  sizes = "100vw",
  priority = false,
  focus,
  className = "",
}: {
  photo: ProjectPhoto;
  alt: string;
  size?: "sm" | "both";
  sizes?: string;
  priority?: boolean;
  focus?: string;
  className?: string;
}) {
  // Photos uploaded in the dashboard have one size only.
  const { src, thumb } = photo;
  return (
    <img
      src={thumb ?? src}
      srcSet={size === "both" && thumb ? `${thumb} ${PHOTO_WIDTH.sm}w, ${src} ${PHOTO_WIDTH.lg}w` : undefined}
      sizes={size === "both" && thumb ? sizes : undefined}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      draggable={false}
      className={`pj-img ${className}`}
      style={focus ? { objectPosition: focus } : undefined}
    />
  );
}
