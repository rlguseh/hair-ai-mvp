import type {
  FitLevel,
  HairDensity,
  HairTexture,
  HairThickness,
} from "@/types/hairstyle";

export const TEXTURES: HairTexture[] = ["직모", "반곱슬", "곱슬"];

export const VOLUME_OPTIONS: Array<{ value: HairDensity; label: string }> = [
  { value: "숱 많음", label: "많음" },
  { value: "보통", label: "보통" },
  { value: "숱 적음", label: "적음" },
];

export const THICKNESS_OPTIONS: Array<{
  value: HairThickness;
  label: string;
  shortLabel: string;
}> = [
  { value: "thin", label: "얇음(힘없이 가라앉는 편)", shortLabel: "얇음" },
  { value: "medium", label: "보통", shortLabel: "보통" },
  { value: "thick", label: "두꺼움(뻣뻣하고 뜨는 편)", shortLabel: "두꺼움" },
];

export function fitBadgeClass(fit: FitLevel): string {
  if (fit === "상") return "bg-[#0F172A] text-[#F8F6F1] border-[#0F172A]";
  if (fit === "중") return "bg-[#F8F6F1] text-[#334155] border-[#E2E8F0]";
  return "bg-white text-[#64748B] border-[#E2E8F0]";
}

export function getThicknessShortLabel(thickness: HairThickness): string {
  return (
    THICKNESS_OPTIONS.find((item) => item.value === thickness)?.shortLabel ??
    "보통"
  );
}

export function getVolumeShortLabel(density: HairDensity): string {
  return (
    VOLUME_OPTIONS.find((item) => item.value === density)?.label ?? "보통"
  );
}
