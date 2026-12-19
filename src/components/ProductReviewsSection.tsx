import React, { useMemo, useState } from 'react';
import { CheckCircle2, MessageSquare, Star, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { FitFeedback, Product } from '../types/store';

type ReviewSort = 'recent' | 'highest' | 'lowest' | 'verified';

const FIT_OPTIONS: Exclude<FitFeedback, ''>[] = [
  'Runs Small',
  'True to Size',
  'Runs Large',
];

const StarRow: React.FC<{ rating: number; size?: string }> = ({
  rating,
  size = 'w-3.5 h-3.5',
}) => (
  <div className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((n) => (
      <Star
        key={n}
        className={`${size} ${n <= Math.round(rating) ? 'text-bronze fill-bronze' : 'text-ink/20'}`}
        strokeWidth={1.6}
      />
    ))}
  </div>
);

export const ProductReviewsSection: React.FC<{ product: Product }> = ({ product }) => {
  const { user, reviews, orders, signInWithGoogle, submitReview, deleteReview } = useStore();

  const productReviews = useMemo(
    () => reviews.filter((r) => r.productId === product.id),
    [reviews, product.id]
  );

  const myReview = useMemo(
    () => (user.isSignedIn ? productReviews.find((r) => r.ownerUid === user.id) : undefined),
    [productReviews, user.isSignedIn, user.id]
  );

  const hasPurchased = useMemo(
    () =>
      user.isSignedIn &&
      orders.some(
        (o) =>
          o.customerId === user.id &&
          o.paymentStatus === 'Paid' &&
          o.items.some((i) => i.productId === product.id)
      ),
    [user.isSignedIn, user.id, orders, product.id]
  );

  const [composerOpen, setComposerOpen] = useState(false);
  const [sortBy, setSortBy] = useState<ReviewSort>('recent');
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [fitFeedback, setFitFeedback] = useState<FitFeedback>('True to Size');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const avgRating = useMemo(() => {
    if (productReviews.length === 0) return 0;
    return productReviews.reduce((s, r) => s + r.rating, 0) / productReviews.length;
  }, [productReviews]);

  const distribution = useMemo(
    () =>
      [5, 4, 3, 2, 1].map((stars) => {
        const count = productReviews.filter((r) => Math.round(r.rating) === stars).length;
        const pct = productReviews.length ? (count / productReviews.length) * 100 : 0;
        return { stars, count, pct };
      }),
    [productReviews]
  );

  const fitConsensus = useMemo(() => {
    const withFit = productReviews.filter((r) => r.fitFeedback);
    if (withFit.length === 0) return null;
    const counts = {
      'Runs Small': withFit.filter((r) => r.fitFeedback === 'Runs Small').length,
      'True to Size': withFit.filter((r) => r.fitFeedback === 'True to Size').length,
      'Runs Large': withFit.filter((r) => r.fitFeedback === 'Runs Large').length,
    };
    const total = withFit.length;
    const top = FIT_OPTIONS.reduce((best, opt) =>
      counts[opt] > counts[best] ? opt : best
    );
    return { counts, total, top };
  }, [productReviews]);

  const sortedReviews = useMemo(() => {
    const list = [...productReviews];
    if (sortBy === 'highest') return list.sort((a, b) => b.rating - a.rating);
    if (sortBy === 'lowest') return list.sort((a, b) => a.rating - b.rating);
    if (sortBy === 'verified') {
      return list.sort(
        (a, b) =>
          Number(b.verifiedPurchase) - Number(a.verifiedPurchase) ||
          b.createdAt.localeCompare(a.createdAt)
      );
    }
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [productReviews, sortBy]);

  const openComposer = () => {
    if (myReview) {
      setRating(myReview.rating);
      setTitle(myReview.title);
      setBody(myReview.body);
      setFitFeedback(myReview.fitFeedback || 'True to Size');
    } else {
      setRating(5);
      setTitle('');
      setBody('');
      setFitFeedback('True to Size');
    }
    setError('');
    setComposerOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await submitReview({
      productId: product.id,
      productName: product.name,
      rating,
      title,
      body,
      fitFeedback,
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Could not submit review.');
      return;
    }
    setComposerOpen(false);
  };

  return (
    <section
      id="client-reviews"
      className="mt-16 pt-12 border-t border-border-warm scroll-mt-28"
    >
      <div className="mb-8">
        <p className="text-[10.5px] font-semibold tracking-[0.24em] uppercase text-taupe">
          CLIENT FEEDBACK
        </p>
        <h2 className="mt-1 font-serif text-[30px] sm:text-[36px] leading-none text-ink">
          Reviews &amp; Fit Notes
        </h2>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Summary Column */}
        <div className="lg:col-span-4 bg-ivory border border-border-warm rounded-2xl p-6 space-y-6">
          <div className="flex items-end justify-between gap-4 pb-5 border-b border-border-warm/70">
            <div>
              <p className="font-serif text-[52px] leading-none text-ink tabular-nums">
                {productReviews.length > 0 ? avgRating.toFixed(1) : '—'}
              </p>
              <div className="mt-2">
                <StarRow rating={avgRating} size="w-4 h-4" />
              </div>
              <p className="mt-1.5 text-[12px] text-taupe tabular-nums">
                {productReviews.length === 0
                  ? 'No reviews yet'
                  : `Based on ${productReviews.length} ${
                      productReviews.length === 1 ? 'review' : 'reviews'
                    }`}
              </p>
            </div>
          </div>

          {/* 5-star Breakdown */}
          <div className="space-y-2">
            {distribution.map((row) => (
              <div key={row.stars} className="flex items-center gap-2.5 text-[12px] tabular-nums">
                <span className="w-7 text-ink font-medium">{row.stars}★</span>
                <div className="flex-1 h-1.5 rounded-full bg-tile overflow-hidden">
                  <div
                    className="h-full bg-bronze rounded-full transition-all duration-300"
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
                <span className="w-6 text-right text-taupe">{row.count}</span>
              </div>
            ))}
          </div>

          {/* Fit Consensus */}
          {fitConsensus && (
            <div className="pt-5 border-t border-border-warm/70 space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.14em]">
                <span className="text-taupe">Fit Consensus</span>
                <span className="text-ink">{fitConsensus.top}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-[10.5px] text-center">
                {FIT_OPTIONS.map((opt) => {
                  const pct = Math.round((fitConsensus.counts[opt] / fitConsensus.total) * 100);
                  return (
                    <div
                      key={opt}
                      className={`py-2 px-1 rounded-lg border tabular-nums ${
                        fitConsensus.top === opt
                          ? 'bg-beige border-ink/30 text-ink font-semibold'
                          : 'bg-white/50 border-border-warm/60 text-taupe'
                      }`}
                    >
                      <p className="truncate">{opt.replace('Runs ', '')}</p>
                      <p className="mt-0.5 text-[11px]">{pct}%</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Action CTA */}
          <div className="pt-2">
            {!user.isSignedIn ? (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="w-full h-11 rounded-full bg-cta text-ivory text-[11.5px] font-semibold tracking-[0.16em] uppercase hover:bg-navy transition-colors"
              >
                Sign in with Google to Review
              </button>
            ) : (
              <button
                type="button"
                onClick={openComposer}
                className="w-full h-11 rounded-full bg-cta text-ivory text-[11.5px] font-semibold tracking-[0.16em] uppercase hover:bg-navy transition-colors"
              >
                {myReview ? 'Edit Your Review' : 'Write a Review'}
              </button>
            )}
            {user.isSignedIn && hasPurchased && (
              <p className="mt-2 text-[11.5px] text-bronze text-center inline-flex items-center justify-center gap-1 w-full">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Eligible for Verified Buyer badge
              </p>
            )}
          </div>
        </div>

        {/* Composer + Reviews List */}
        <div className="lg:col-span-8 space-y-6">
          {composerOpen && user.isSignedIn && (
            <form
              onSubmit={handleSubmit}
              className="bg-ivory border border-ink/25 rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif text-[24px] text-ink">
                  {myReview ? 'Update Your Review' : 'Share Your Feedback'}
                </h3>
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="text-[11px] font-semibold uppercase tracking-[0.14em] text-taupe hover:text-ink"
                >
                  Cancel
                </button>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-[#FEE2E2]/80 border border-[#DC2626]/30 text-[12.5px] text-[#991B1B]">
                  {error}
                </div>
              )}

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-taupe mb-2">
                  Your Rating *
                </p>
                <div className="inline-flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = star <= (hoverRating || rating);
                    return (
                      <button
                        key={star}
                        type="button"
                        aria-label={`Rate ${star} star${star === 1 ? '' : 's'}`}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        onClick={() => setRating(star)}
                        className="p-1 transition-transform active:scale-95"
                      >
                        <Star
                          className={`w-7 h-7 ${active ? 'text-bronze fill-bronze' : 'text-ink/20'}`}
                          strokeWidth={1.5}
                        />
                      </button>
                    );
                  })}
                  <span className="ml-2 text-[13px] font-semibold text-ink tabular-nums">
                    {rating} / 5
                  </span>
                </div>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-taupe mb-2">
                  How did it fit?
                </p>
                <div className="flex flex-wrap gap-2">
                  {FIT_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setFitFeedback(opt)}
                      className={`h-9 px-4 rounded-full text-[11.5px] font-semibold transition-colors ${
                        fitFeedback === opt
                          ? 'bg-cta text-ivory'
                          : 'bg-beige border border-border-warm text-ink hover:border-ink/40'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-taupe">
                  Headline (Optional)
                </span>
                <input
                  maxLength={100}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Heavy drape and clean neckline"
                  className="mt-1 w-full h-11 px-3.5 rounded-xl bg-white border border-border-warm text-[13.5px] text-ink focus:outline-none focus:border-ink"
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-taupe">
                  Review *
                </span>
                <textarea
                  required
                  maxLength={1000}
                  rows={4}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Share honest feedback on fabric weight, stitching, and fit…"
                  className="mt-1 w-full p-3.5 rounded-xl bg-white border border-border-warm text-[13.5px] text-ink focus:outline-none focus:border-ink resize-y"
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="h-11 px-8 rounded-full bg-cta text-ivory text-[11.5px] font-semibold tracking-[0.16em] uppercase hover:bg-navy disabled:opacity-60"
              >
                {submitting ? 'Publishing…' : myReview ? 'Update Review' : 'Publish Review'}
              </button>
            </form>
          )}

          {productReviews.length > 0 && (
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-border-warm/70">
              <p className="text-[12px] font-medium text-taupe tabular-nums">
                {sortedReviews.length} {sortedReviews.length === 1 ? 'review' : 'reviews'}
              </p>
              <select
                aria-label="Sort reviews"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as ReviewSort)}
                className="h-9 px-3 rounded-full bg-ivory border border-border-warm text-[12px] font-medium text-ink focus:outline-none"
              >
                <option value="recent">Most Recent</option>
                <option value="highest">Highest Rated</option>
                <option value="lowest">Lowest Rated</option>
                <option value="verified">Verified Buyers</option>
              </select>
            </div>
          )}

          {sortedReviews.length === 0 ? (
            <div className="bg-ivory border border-border-warm rounded-2xl py-14 px-6 text-center space-y-2.5">
              <MessageSquare className="w-9 h-9 text-taupe/60 mx-auto" strokeWidth={1.3} />
              <p className="font-serif text-[24px] text-ink">No client reviews yet</p>
              <p className="text-[13px] text-taupe max-w-sm mx-auto">
                Be the first to share honest feedback on fabric weight, sizing, and drape for {product.name}.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {sortedReviews.map((rev) => {
                const canDelete =
                  user.isSignedIn && (rev.ownerUid === user.id || Boolean(user.isAdmin));
                const dateStr = new Date(rev.createdAt).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                });
                return (
                  <article
                    key={rev.id}
                    className="bg-ivory border border-border-warm rounded-2xl p-5 sm:p-6 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <StarRow rating={rev.rating} />
                          {rev.verifiedPurchase && (
                            <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-bronze">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Verified Buyer
                            </span>
                          )}
                          {rev.fitFeedback && (
                            <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-taupe">
                              · Fit: {rev.fitFeedback}
                            </span>
                          )}
                        </div>
                        {rev.title && (
                          <h3 className="font-serif text-[21px] text-ink leading-snug">
                            {rev.title}
                          </h3>
                        )}
                      </div>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => void deleteReview(rev.id)}
                          aria-label="Delete review"
                          className="w-8 h-8 rounded-lg border border-border-warm flex items-center justify-center text-taupe hover:text-[#991B1B] hover:border-[#DC2626]/40 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <p className="text-[13.5px] leading-[1.65] text-ink/85 whitespace-pre-line">
                      {rev.body}
                    </p>

                    <div className="flex items-center justify-between text-[11.5px] text-taupe pt-2 border-t border-border-warm/50">
                      <span className="font-semibold text-ink/80">{rev.authorName}</span>
                      <span className="tabular-nums">{dateStr}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
