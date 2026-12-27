import HairFitClient from "@/components/HairFitClient";

export default function HomePage() {
  const isMockMode =
    process.env.AI_MOCK_MODE?.trim().toLowerCase() !== "false";

  return <HairFitClient initialMockMode={isMockMode} />;
}
