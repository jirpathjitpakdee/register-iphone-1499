import Image from "next/image";

const MARK = { src: "/brand/next-ett-mark.png", width: 254, height: 160 };
const WORDMARK = { src: "/brand/next-ett-wordmark.png", width: 597, height: 80 };

// markHeight in px; wordmark height is derived to keep the header proportions.
export function BrandLogo({
  markHeight = 28,
  wordmarkHeight = 14,
  caption,
  captionClassName = "mt-1 whitespace-nowrap text-xs font-medium tracking-wide text-slate-600",
  labelled = true,
  className = "",
}) {
  const markWidth = Math.round((markHeight * MARK.width) / MARK.height);
  const wordWidth = Math.round((wordmarkHeight * WORDMARK.width) / WORDMARK.height);

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <Image
        src={MARK.src}
        alt=""
        width={markWidth}
        height={markHeight}
        style={{ width: markWidth, height: markHeight }}
        className="shrink-0"
        priority
      />
      <span className="flex flex-col leading-none">
        <Image
          src={WORDMARK.src}
          alt=""
          width={wordWidth}
          height={wordmarkHeight}
          style={{ width: wordWidth, height: wordmarkHeight }}
          className="shrink-0"
          priority
        />
        {caption ? <span className={captionClassName}>{caption}</span> : null}
      </span>
      {labelled ? null : <span className="sr-only">NEXT ETT</span>}
    </span>
  );
}
