export default function BrandIcon({ name, size = 20, alt = "", className = "" }) {
  return (
    <img
      src={`/assets/icons/${name}.svg`}
      alt={alt}
      width={size}
      height={size}
      aria-hidden={alt === "" ? true : undefined}
      className={`inline-block shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
