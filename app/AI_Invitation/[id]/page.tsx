import InvitationsClient from "../../invitations/InvitationsClient";

export const metadata = {
  title: "AI Invitation | HAI SUPER HERO",
};

export default function AiInvitationEntryPage({ params }: { params: { id: string } }) {
  return <InvitationsClient initialId={decodeURIComponent(params.id)} />;
}
