import { landingHtml } from "./landing-html";

export default function LandingPage() {
  return (
    <div
      className="contents"
      dangerouslySetInnerHTML={{ __html: landingHtml }}
    />
  );
}
