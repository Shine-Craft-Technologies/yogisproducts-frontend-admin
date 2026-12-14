"use client";

import { useEffect, useState, useRef } from "react";
import { Box, Pause, Play, Maximize2, Minimize2, RefreshCw, Sun, Moon, Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Model3dViewerProps {
  src: string;
  alt?: string;
  className?: string;
  height?: number | string;
  autoRotate?: boolean;
  showControls?: boolean;
}

export function Model3dViewer({
  src,
  alt = "3D Model Preview",
  className,
  height = 360,
  autoRotate = true,
  showControls = true,
}: Model3dViewerProps) {
  const [hasError, setHasError] = useState(false);
  const [rotating, setRotating] = useState(autoRotate);
  const [darkBg, setDarkBg] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const viewerRef = useRef<any>(null);

  useEffect(() => {
    // Ensure @google/model-viewer is registered
    if (typeof window !== "undefined" && !customElements.get("model-viewer")) {
      import("@google/model-viewer").catch((err) => {
        console.error("Failed to load @google/model-viewer", err);
        setHasError(true);
      });
    }
  }, []);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;

    const handleError = () => {
      setHasError(true);
    };

    const handleLoad = () => {
      setHasError(false);
    };

    viewer.addEventListener("error", handleError);
    viewer.addEventListener("load", handleLoad);

    return () => {
      viewer.removeEventListener("error", handleError);
      viewer.removeEventListener("load", handleLoad);
    };
  }, [src]);

  const toggleRotation = () => {
    setRotating((prev) => !prev);
    if (viewerRef.current) {
      viewerRef.current.autoRotate = !rotating;
    }
  };

  const resetView = () => {
    if (viewerRef.current) {
      viewerRef.current.cameraOrbit = "0deg 75deg 105%";
      viewerRef.current.cameraTarget = "auto auto auto";
      viewerRef.current.fieldOfView = "auto";
    }
  };

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      window.dispatchEvent(new Event("resize"));
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const fileExtension = src ? (src.startsWith("blob:") ? "3D" : src.split(".").pop()?.toUpperCase() || "3D") : "3D";

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative flex flex-col items-center justify-center overflow-hidden rounded-xl border transition-all select-none",
        darkBg ? "bg-zinc-950 text-white" : "bg-neutral-100 text-neutral-900",
        isFullscreen ? "fixed inset-0 z-50 h-screen w-screen rounded-none border-none" : "w-full",
        className
      )}
      style={{ height: isFullscreen ? "100vh" : typeof height === "number" ? `${height}px` : height }}
    >
      {/* Background Grid Accent */}
      <div
        className={cn(
          "pointer-events-none absolute inset-0 opacity-20",
          darkBg
            ? "bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:16px_16px]"
            : "bg-[radial-gradient(#0284c7_1px,transparent_1px)] [background-size:16px_16px]"
        )}
      />

      {/* 3D Model Web Component */}
      {src && !hasError && (
        <model-viewer
          ref={viewerRef}
          src={src}
          alt={alt}
          camera-controls
          auto-rotate={rotating ? "" : undefined}
          auto-rotate-delay="0"
          rotation-per-second="30deg"
          shadow-intensity="1.2"
          shadow-softness="0.8"
          exposure="1.0"
          loading="eager"
          reveal="auto"
          touch-action="pan-y"
          style={{
            width: "100%",
            height: "100%",
            outline: "none",
          }}
        >
          {/* Native Poster / Progress Slot */}
          <div slot="poster" className="flex h-full w-full items-center justify-center bg-black/40 backdrop-blur-xs">
            <div className="flex flex-col items-center gap-2 text-muted-foreground animate-pulse">
              <Loader2 className="size-8 animate-spin text-emerald-500" />
              <span className="text-xs font-medium text-emerald-400">Loading 3D Mesh...</span>
            </div>
          </div>
        </model-viewer>
      )}

      {/* Error Fallback */}
      {hasError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-background/90 z-20">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive mb-3">
            <Box className="size-6" />
          </div>
          <h4 className="text-sm font-semibold">Unable to Render 3D Model</h4>
          <p className="text-xs text-muted-foreground mt-1 max-w-xs">
            The file ({fileExtension}) could not be rendered in WebGL. You can inspect or download the raw asset directly.
          </p>
          {!src.startsWith("blob:") && (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="mt-4 gap-2"
            >
              <a href={src} target="_blank" rel="noreferrer" download>
                <Download className="size-4" /> Download Raw File
              </a>
            </Button>
          )}
        </div>
      )}

      {/* Header Info Overlay */}
      <div className="pointer-events-none absolute top-3 left-3 z-10 flex items-center gap-2">
        <span className="rounded-md bg-black/60 px-2 py-0.5 text-[11px] font-mono font-semibold tracking-wider text-white backdrop-blur-md">
          .{fileExtension}
        </span>
        <span className="text-[11px] text-muted-foreground bg-black/40 px-2 py-0.5 rounded-md backdrop-blur-md">
          Drag to Orbit / Scroll to Zoom
        </span>
      </div>

      {/* Bottom Floating Control Bar */}
      {showControls && !hasError && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1 rounded-full border border-white/10 bg-black/70 p-1.5 shadow-lg backdrop-blur-md">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="text-white hover:bg-white/20"
            onClick={toggleRotation}
            title={rotating ? "Pause Rotation" : "Auto Rotate"}
          >
            {rotating ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="text-white hover:bg-white/20"
            onClick={resetView}
            title="Reset Camera"
          >
            <RefreshCw className="size-3.5" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="text-white hover:bg-white/20"
            onClick={() => setDarkBg(!darkBg)}
            title="Toggle Background"
          >
            {darkBg ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="text-white hover:bg-white/20"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
          >
            {isFullscreen ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
          </Button>
        </div>
      )}
    </div>
  );
}
