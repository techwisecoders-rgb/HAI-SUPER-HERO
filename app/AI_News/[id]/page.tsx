import NewsClient from "../../news/NewsClient";

export const metadata = {
  title: "AI News | HAI SUPER HERO",
};

export default function AiNewsEntryPage({ params }: { params: { id: string } }) {
  return <NewsClient initialId={decodeURIComponent(params.id)} />;
}
