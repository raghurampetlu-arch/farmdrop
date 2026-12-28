export default function FarmDropLogo({ className = 'w-12 h-12 rounded-xl object-contain bg-white border border-green-200 p-0.5 shadow-xs shrink-0' }: { className?: string }) {
  return <img alt="FarmDrop" className={className} src="/farmdrop-icon.png?v=5" />;
}
