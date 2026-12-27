interface SplitTextProps {
  text: string;
  className?: string;
  delay?: number;
}

/** Reveals text word by word with a rising, blur-to-focus stagger. Plain CSS
 * (.enter-word in globals.css), so it plays as soon as the page paints. */
export function SplitText({ text, className, delay = 0 }: SplitTextProps) {
  const words = text.split(" ");

  return (
    <span className={className}>
      {words.map((word, index) => (
        <span
          key={index}
          className="inline-block overflow-hidden pb-1 align-bottom"
        >
          <span
            className="enter-word inline-block"
            style={{ animationDelay: `${delay + index * 0.06}s` }}
          >
            {word}
            {/* Non-breaking: a plain space at the end of an inline-block is dropped. */}
            {index < words.length - 1 ? "\u00A0" : ""}
          </span>
        </span>
      ))}
    </span>
  );
}
