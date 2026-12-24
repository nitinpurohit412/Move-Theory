import React from "react";

type RookIconProps = {
  /** Width and height of the icon, in pixels */
  size?: number;
  /** Main rook color */
  color?: string;
  /** Accent color for the light squares */
  accent?: string;
  /** Rounded tile background; use "transparent" for no background */
  background?: string;
  className?: string;
};

export default function RookIcon({
  size = 32,
  color = "#1E2621",
  accent = "#D8AD65",
  background = "#D8AD65",
  className,
}: RookIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className={className}
      role="img"
      aria-label="Chess rook icon"
      focusable="false"
    >
      {background !== "transparent" && (
        <rect width="32" height="32" rx="6" fill={background} />
      )}

      <path
        fill={color}
        d="M5 3h5v4h3.5V3h5v4H22V3h5v10H5zM8 13h16v12H8zM4 25h24v5H4z"
      />

      <path
        fill={accent}
        d="M10 15h6v4h-6zM16 19h6v4h-6z"
      />
    </svg>
  );
}