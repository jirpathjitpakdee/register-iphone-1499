import Image from "next/image";
import Link from "next/link";

const DEFAULT_FRAME =
  "overflow-hidden rounded-[2rem] border border-[#c6d9ec] bg-[#0f2e52] p-1.5 shadow-xl shadow-blue-900/15";

export function CampaignPoster({
  media,
  sizes,
  quality = 88,
  className = "",
  frameClassName = DEFAULT_FRAME,
  rounded = "rounded-[1.6rem]",
  imageClassName = "",
  href,
  linkClassName = "",
  actionLabel = "เริ่มลงทะเบียน iPhone 18 Pro Max",
  loading = "lazy",
}) {
  const image = (
    <Image
      src={media.src}
      alt={media.alt}
      width={media.width}
      height={media.height}
      sizes={sizes}
      quality={quality}
      loading={loading}
      className={`block h-auto w-full ${rounded} ${imageClassName}`.trim()}
    />
  );

  if (href) {
    return (
      <div className={`${frameClassName} ${className}`.trim()}>
        <Link
          href={href}
          aria-label={actionLabel || undefined}
          className={`group block overflow-hidden ${rounded} focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 ${linkClassName}`.trim()}
        >
          {image}
        </Link>
      </div>
    );
  }

  return <div className={`${frameClassName} ${className}`.trim()}>{image}</div>;
}
