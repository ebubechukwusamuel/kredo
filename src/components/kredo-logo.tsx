import Link from "next/link"
import { cn } from "@/lib/utils"

export function KredoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="34 22 136 156" className={className} aria-hidden="true">
      <rect x="34" y="22" width="56" height="156" rx="28" fill="#2F5BFF"/>
      <path d="M98 98V66Q98 22 142 22H170V54Q170 98 126 98Z" fill="#FF5A36"/>
      <path d="M98 102H126Q170 102 170 146V178H142Q98 178 98 134Z" fill="#FFB800"/>
    </svg>
  )
}

/** "kredo" set in Unbounded, drawn as a shape. Takes the current text colour. */
export function KredoWordmark({ className }: { className?: string }) {
  return (
    <svg viewBox="60 -770 3390 786" className={className} role="img" aria-label="Kredo" fill="currentColor">
      <path d="M245 -151 194 -168 521 -570H720L227 0H60V-770H245ZM359 -279 497 -380 735 0H524ZM732 -570H920L954 -365V0H768V-380ZM1226 -578V-418Q1199 -424 1172 -427Q1146 -430 1124 -430Q1076 -430 1038 -410Q999 -391 976 -349Q954 -307 954 -240L917 -286Q924 -347 940 -401Q956 -455 984 -496Q1012 -538 1054 -562Q1095 -586 1154 -586Q1171 -586 1190 -584Q1209 -582 1226 -578ZM1598 16Q1496 16 1416 -22Q1335 -60 1289 -128Q1243 -196 1243 -287Q1243 -376 1287 -443Q1331 -510 1408 -548Q1486 -586 1584 -586Q1684 -586 1756 -542Q1828 -498 1867 -418Q1906 -338 1906 -230H1392V-347H1804L1737 -305Q1734 -352 1714 -384Q1695 -417 1663 -434Q1631 -452 1587 -452Q1539 -452 1504 -433Q1469 -414 1450 -380Q1430 -346 1430 -301Q1430 -244 1456 -204Q1481 -164 1530 -143Q1578 -122 1648 -122Q1712 -122 1776 -140Q1840 -157 1891 -189V-68Q1833 -28 1758 -6Q1684 16 1598 16ZM2490 0 2465 -215 2499 -283 2466 -369 2512 -770H2705L2648 -299L2682 0ZM2533 -285Q2518 -194 2476 -126Q2434 -59 2370 -22Q2306 16 2226 16Q2142 16 2078 -22Q2015 -60 1979 -128Q1943 -195 1943 -285Q1943 -375 1979 -442Q2015 -510 2078 -548Q2142 -586 2226 -586Q2306 -586 2370 -548Q2434 -511 2476 -444Q2519 -377 2533 -285ZM2131 -285Q2131 -239 2150 -204Q2169 -168 2202 -148Q2236 -127 2280 -127Q2324 -127 2364 -148Q2403 -168 2433 -204Q2463 -239 2478 -285Q2463 -331 2433 -366Q2403 -402 2364 -422Q2324 -443 2280 -443Q2236 -443 2202 -422Q2169 -402 2150 -366Q2131 -331 2131 -285ZM3089 16Q2981 16 2900 -22Q2819 -60 2774 -128Q2729 -196 2729 -285Q2729 -375 2774 -442Q2819 -510 2900 -548Q2982 -586 3089 -586Q3197 -586 3278 -548Q3360 -510 3405 -442Q3450 -375 3450 -285Q3450 -195 3405 -128Q3360 -60 3278 -22Q3197 16 3089 16ZM3089 -124Q3144 -124 3182 -144Q3221 -163 3242 -199Q3262 -235 3262 -285Q3262 -335 3242 -371Q3221 -407 3182 -426Q3144 -446 3089 -446Q3036 -446 2997 -426Q2958 -407 2937 -371Q2916 -335 2916 -285Q2916 -235 2937 -199Q2958 -163 2997 -144Q3036 -124 3089 -124Z" />
    </svg>
  )
}

type KredoLogoProps = {
  href?: string
  tagline?: boolean
  className?: string
}

export function KredoLogo({
  href = "/dashboard",
  tagline = true,
  className,
}: KredoLogoProps) {
  return (
    <Link href={href} className={cn("flex items-center gap-3", className)}>
      <KredoMark className="h-9 w-auto shrink-0" />
      <span>
        <KredoWordmark className="block h-[18px] w-auto text-white" />
        {tagline && (
          <span className="mt-1.5 block text-[9px] font-semibold uppercase leading-none tracking-[0.22em] text-white/45">
            Freelancer OS
          </span>
        )}
      </span>
    </Link>
  )
}
