// Transition douce entre les pages publiques (fondu + léger décalage).
export default function PublicTemplate({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="animate-fade-up [animation-duration:450ms] [animation-fill-mode:backwards]">
      {children}
    </div>
  );
}
