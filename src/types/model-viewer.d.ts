import type * as React from "react";

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "model-viewer": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & {
          src?: string;
          "ios-src"?: string;
          alt?: string;
          poster?: string;
          loading?: "auto" | "lazy" | "eager";
          reveal?: "auto" | "manual" | "interaction";
          "auto-rotate"?: boolean | string;
          "auto-rotate-delay"?: number | string;
          "rotation-per-second"?: string;
          "camera-controls"?: boolean | string;
          "touch-action"?: string;
          "shadow-intensity"?: number | string;
          "shadow-softness"?: number | string;
          exposure?: number | string;
          "camera-orbit"?: string;
          "camera-target"?: string;
          "field-of-view"?: string;
          "min-camera-orbit"?: string;
          "max-camera-orbit"?: string;
          "min-field-of-view"?: string;
          "max-field-of-view"?: string;
          "interaction-prompt"?: string;
          "interaction-prompt-style"?: string;
          "environment-image"?: string;
          "skybox-image"?: string;
          ar?: boolean | string;
          "ar-modes"?: string;
          "ar-scale"?: string;
          "ar-placement"?: string;
          seamless?: boolean | string;
          children?: React.ReactNode;
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          ref?: any;
        },
        HTMLElement
      >;
    }
  }
}

declare global {
  namespace JSX {
    interface IntrinsicElements {
      "model-viewer": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & {
          src?: string;
          "ios-src"?: string;
          alt?: string;
          poster?: string;
          loading?: "auto" | "lazy" | "eager";
          reveal?: "auto" | "manual" | "interaction";
          "auto-rotate"?: boolean | string;
          "auto-rotate-delay"?: number | string;
          "rotation-per-second"?: string;
          "camera-controls"?: boolean | string;
          "touch-action"?: string;
          "shadow-intensity"?: number | string;
          "shadow-softness"?: number | string;
          exposure?: number | string;
          "camera-orbit"?: string;
          "camera-target"?: string;
          "field-of-view"?: string;
          "min-camera-orbit"?: string;
          "max-camera-orbit"?: string;
          "min-field-of-view"?: string;
          "max-field-of-view"?: string;
          "interaction-prompt"?: string;
          "interaction-prompt-style"?: string;
          "environment-image"?: string;
          "skybox-image"?: string;
          ar?: boolean | string;
          "ar-modes"?: string;
          "ar-scale"?: string;
          "ar-placement"?: string;
          seamless?: boolean | string;
          children?: React.ReactNode;
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          ref?: any;
        },
        HTMLElement
      >;
    }
  }
}
