import LetterClient from "../../letter/LetterClient";

export const metadata = {
  title: "AI Letter | HAI SUPER HERO",
};

export default function AiLetterEntryPage({ params }: { params: { id: string } }) {
  return <LetterClient initialId={decodeURIComponent(params.id)} />;
}
