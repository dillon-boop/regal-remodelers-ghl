export default function FormPrivacyNotice({ light = false }: { light?: boolean }) {
  return <p className={`mt-4 text-xs leading-5 ${light ? "text-[#666158]" : "text-white/65"}`}>
    By submitting, you agree that Regal Remodelers may contact you about your project. Read our{" "}
    <a href="/privacy-policy" className="rounded-sm font-semibold underline underline-offset-4 transition-colors hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current">Privacy Policy</a>{" "}
    to learn how we handle your information.
  </p>;
}
