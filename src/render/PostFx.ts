import { Effect } from "@babylonjs/core/Materials/effect";
import { PostProcess } from "@babylonjs/core/PostProcesses/postProcess";
import type { Camera } from "@babylonjs/core/Cameras/camera";
import type { Engine } from "@babylonjs/core/Engines/engine";

const SHADER_NAME = "stillwaterPostFx";

Effect.ShadersStore[`${SHADER_NAME}FragmentShader`] = /* glsl */ `
  precision highp float;
  varying vec2 vUV;
  uniform sampler2D textureSampler;
  uniform vec4 uParamsA; // x: time, y: vhsAmount, z: distortion, w: underwater
  uniform vec4 uParamsB; // x: brightness, y: flashWhite, z: dangerVignette, w: filterMode (0=std, 1=amber, 2=cyan, 3=bw)

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main(void) {
    float t = uParamsA.x;
    float vhs = uParamsA.y;
    float dist = uParamsA.z;
    float under = uParamsA.w;

    vec2 uv = vUV;

    // Ondulation sous-marine
    if (under > 0.01) {
      uv.x += sin(uv.y * 18.0 + t * 3.4) * 0.006 * under;
      uv.y += cos(uv.x * 14.0 + t * 2.7) * 0.005 * under;
    }

    // Tracking glitch VHS / brouillage faux positif / L'Écho
    if (dist > 0.01) {
      float band = step(0.84, sin(uv.y * 22.0 + t * 18.0));
      float jitter = (hash(vec2(floor(uv.y * 90.0), floor(t * 24.0))) - 0.5) * 0.055 * dist;
      uv.x += jitter + band * 0.02 * dist * sin(t * 45.0);
    }

    // Aberration chromatique légère (renforcée en mode viseur VHS ou anomalie)
    float chroma = (0.0008 + vhs * 0.0022 + dist * 0.0095);
    vec2 dir = uv - vec2(0.5);
    float r = texture2D(textureSampler, clamp(uv + dir * chroma * 1.4, 0.001, 0.999)).r;
    float g = texture2D(textureSampler, clamp(uv, 0.001, 0.999)).g;
    float b = texture2D(textureSampler, clamp(uv - dir * chroma * 1.4, 0.001, 0.999)).b;
    vec3 col = vec3(r, g, b);

    // Scanlines + grain fin VHS
    if (vhs > 0.01 || dist > 0.01) {
      float scan = sin(uv.y * 460.0 + t * 8.0) * 0.5 + 0.5;
      col *= 1.0 - (vhs * 0.065 + dist * 0.14) * scan;
      float grain = (hash(uv * vec2(640.0, 360.0) + fract(t * 17.3)) - 0.5) * (0.045 * vhs + 0.22 * dist);
      col += grain;
    }

    // Filtre cosmétique du caméscope (si actif en viseur)
    float mode = uParamsB.w;
    if (vhs > 0.25 && mode > 0.5) {
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      if (mode < 1.5) {
        col = mix(col, vec3(lum * 1.18, lum * 0.86, lum * 0.42), 0.55 * vhs);
      } else if (mode < 2.5) {
        col = mix(col, vec3(lum * 0.52, lum * 1.12, lum * 1.18), 0.55 * vhs);
      } else {
        col = mix(col, vec3(lum * 1.08), 0.82 * vhs);
      }
    }

    // Teinte immergée
    if (under > 0.01) {
      col = mix(col, col * vec3(0.55, 0.92, 1.04) + vec3(0.0, 0.06, 0.09), under * 0.65);
    }

    // Vignette douce + danger / apnée
    float dCenter = length(uv - 0.5);
    float vig = smoothstep(0.32, 0.88, dCenter);
    col *= 1.0 - vig * (0.28 + vhs * 0.18);
    if (uParamsB.z > 0.01) {
      col = mix(col, vec3(0.75, 0.06, 0.05), vig * uParamsB.z * 0.68);
    }

    // Luminosité calibrée + flash de surcharge / Fin 5
    col *= uParamsB.x;
    col = mix(col, vec3(1.0), clamp(uParamsB.y, 0.0, 1.0));

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

export class PostFx {
  private pass: PostProcess | null = null;
  time = 0;
  vhsAmount = 0.15;
  distortion = 0;
  underwater = 0;
  brightness = 1.0;
  flashWhite = 0;
  dangerVignette = 0;
  filterMode = 0;

  attach(camera: Camera, engine: Engine): void {
    this.dispose();
    this.pass = new PostProcess(
      "stillwater_postfx",
      SHADER_NAME,
      ["uParamsA", "uParamsB"],
      null,
      1.0,
      camera,
      undefined,
      engine,
    );
    this.pass.onApply = (effect) => {
      effect.setFloat4("uParamsA", this.time, this.vhsAmount, this.distortion, this.underwater);
      effect.setFloat4("uParamsB", this.brightness, this.flashWhite, this.dangerVignette, this.filterMode);
    };
  }

  update(dt: number): void {
    this.time += dt;
    if (this.flashWhite > 0) {
      this.flashWhite = Math.max(0, this.flashWhite - dt * 1.9);
    }
  }

  dispose(): void {
    this.pass?.dispose();
    this.pass = null;
  }
}
