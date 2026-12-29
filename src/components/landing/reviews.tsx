import { prisma } from "@/lib/db"

/** Real ratings only: the person agreed and the admin approved. Nothing shows until there is one. */
export async function Reviews() {
  const reviews = await prisma.rating.findMany({
    where: { approved: true, mayShow: true, user: { suspendedAt: null } },
    orderBy: { updatedAt: "desc" },
    take: 6,
    select: { userId: true, stars: true, comment: true, user: { select: { name: true, brandName: true } } },
  }).catch(() => [])
  if (!reviews.length) return null
  return (
    <section aria-labelledby="reviews" style={{ padding: "90px 0", position: "relative", background: "var(--night)" }}>
      <div className="kh-wrap">
        <h2 id="reviews" style={{ fontSize: "clamp(2rem, 4.5vw, 3rem)", textAlign: "center" }}>What people say</h2>
        <ul className="kh-reviews">
          {reviews.map((r) => (
            <li key={r.userId}>
              <span aria-label={`${r.stars} out of 5`}>{"★".repeat(r.stars)}</span>
              <p>{r.comment}</p>
              <small>{r.user.name || r.user.brandName}{r.user.brandName && r.user.name ? `, ${r.user.brandName}` : ""}</small>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
