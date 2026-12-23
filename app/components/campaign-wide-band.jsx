import Image from "next/image";
import Link from "next/link";

export function CampaignWideBand({
  media,
  href,
  sizes,
  quality = 88,
  actionLabel = "เริ่มลงทะเบียน iPhone 18 Pro Max",
  className = "",
}) {
  return (
    <Link
      href={href}
      aria-label={actionLabel || undefined}
      className={`group block overflow-hidden rounded-[2rem] border border-[#c6d9ec] bg-[#0f2e52] shadow-xl shadow-blue-900/15 transition hover:shadow-2xl hover:shadow-blue-900/20 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 ${className}`.trim()}
    >
      <Image
        src={media.src}
        alt={media.alt}
        width={media.width}
        height={media.height}
        sizes={sizes}
        quality={quality}
        loading="lazy"
        className="block h-auto w-full transition duration-500 group-hover:scale-[1.01]"
      />
    </Link>
  );
}
