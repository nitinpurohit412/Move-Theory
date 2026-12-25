'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Layers,
  Mail,
  MessageSquareHeart,
  Send,
  Sparkles,
  Star,
} from 'lucide-react';
import { toast } from 'sonner';

import { OPENINGS } from '@/data/openings';
import { CONTACT } from '@/data/contact';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';

type Category = 'review' | 'feedback' | 'new-opening' | 'new-variation';

const CATEGORIES: {
  id: Category;
  label: string;
  description: string;
}[] = [
  {
    id: 'review',
    label: 'Review',
    description: 'Rate your experience with Move Theory',
  },
  {
    id: 'feedback',
    label: 'Feedback',
    description: 'Report a bug or suggest an improvement',
  },
  {
    id: 'new-opening',
    label: 'Request opening',
    description: 'Ask for a brand-new opening to be added',
  },
  {
    id: 'new-variation',
    label: 'Request variation',
    description: 'Ask for another line in an existing opening',
  },
];

export default function FeedbackPage() {
  const { user, displayName } = useAuth();

  const [category, setCategory] = useState<Category>('review');
  const [rating, setRating] = useState<number>(5);
  const [openingId, setOpeningId] = useState<string>('');
  const [openingSearch, setOpeningSearch] = useState<string>('');
  const [openingName, setOpeningName] = useState<string>('');
  const [variationName, setVariationName] = useState<string>('');
  const [side, setSide] = useState<'white' | 'black' | 'both'>('both');
  const [moves, setMoves] = useState<string>('');
  const [message, setMessage] = useState<string>('');

  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const selectedOpening = useMemo(
    () => OPENINGS.find((o) => o.id === openingId) ?? null,
    [openingId]
  );

  // Narrow the ~1,500 openings for the dropdown — rendering every option
  // makes the native picker unusable on mobile.
  const matchingOpenings = useMemo(() => {
    const q = openingSearch.trim().toLowerCase();
    const list = q
      ? OPENINGS.filter((o) => o.name.toLowerCase().includes(q))
      : OPENINGS;
    return list.slice(0, 60);
  }, [openingSearch]);

  // Always keep the currently selected opening visible, even if it no longer
  // matches the search text.
  const openingOptions = useMemo(() => {
    if (
      selectedOpening &&
      !matchingOpenings.some((o) => o.id === selectedOpening.id)
    ) {
      return [selectedOpening, ...matchingOpenings];
    }
    return matchingOpenings;
  }, [matchingOpenings, selectedOpening]);

  const subject = useMemo(() => {
    if (category === 'review') return `Move Theory Review (${rating}/5)`;
    if (category === 'feedback') return 'Move Theory Feedback';
    if (category === 'new-opening') {
      return `Move Theory Opening Request: ${openingName || 'New Opening'}`;
    }
    return `Move Theory Variation Request: ${
      selectedOpening?.name || openingName || 'Existing Opening'
    }`;
  }, [category, rating, openingName, selectedOpening]);

  const composedBody = useMemo(() => {
    const lines: string[] = [];
    lines.push(`Category: ${category}`);
    if (user?.email) lines.push(`From: ${displayName ?? ''} <${user.email}>`);
    if (category === 'review') lines.push(`Rating: ${rating}/5`);
    if (category === 'new-variation') {
      lines.push(
        `Existing opening: ${
          selectedOpening?.name || openingName || '(not specified)'
        }`
      );
      lines.push(`Requested variation / line: ${variationName || '(not specified)'}`);
      lines.push(`Side: ${selectedOpening?.side ?? side}`);
    }
    if (category === 'new-opening') {
      lines.push(`Requested opening: ${openingName || '(not specified)'}`);
      lines.push(`Side: ${side}`);
    }
    if (moves.trim()) lines.push(`Suggested moves (SAN): ${moves.trim()}`);
    lines.push('');
    lines.push(message.trim() || '(no extra message)');
    return lines.join('\n');
  }, [
    category,
    user,
    displayName,
    rating,
    selectedOpening,
    openingName,
    variationName,
    side,
    moves,
    message,
  ]);

  const gmailLink = useMemo(
    () => CONTACT.gmailCompose(subject, composedBody),
    [subject, composedBody]
  );

  const mailtoLink = useMemo(
    () => CONTACT.mailto(subject, composedBody),
    [subject, composedBody]
  );

  function validate(): string | null {
    if (category === 'new-opening' && !openingName.trim()) {
      return 'Please enter the name of the opening you want.';
    }
    if (category === 'new-variation') {
      if (!openingId) {
        return 'Please select the existing opening.';
      }
      if (!variationName.trim()) {
        return 'Please describe the variation or line you want added.';
      }
    }
    if (!message.trim() && category !== 'review') {
      return 'Please write a short message.';
    }
    if (category === 'review' && !message.trim()) {
      return 'Please write a short review message.';
    }
    return null;
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(
        `To: ${CONTACT.gmail}\nSubject: ${subject}\n\n${composedBody}`
      );
      setCopied(true);
      toast.success('Copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy to clipboard');
    }
  }

  async function handleSubmitDirect(e: React.FormEvent) {
    e.preventDefault();
    const err = validate();
    if (err) {
      toast.error(err);
      return;
    }

    if (!supabase) {
      toast.error('Cloud submission unavailable — use Send via Gmail instead.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.from('feedback_requests').insert({
        user_id: user?.id ?? null,
        user_email: user?.email ?? null,
        username: displayName ?? null,
        category,
        rating: category === 'review' ? rating : null,
        opening_id:
          category === 'new-variation'
            ? selectedOpening?.id ?? null
            : null,
        opening_name:
          category === 'new-opening'
            ? openingName.trim() || null
            : category === 'new-variation'
            ? selectedOpening?.name ?? null
            : null,
        variation_name:
          category === 'new-variation' ? variationName.trim() : null,
        side:
          category === 'new-variation'
            ? selectedOpening?.side ?? null
            : category === 'new-opening'
            ? side
            : null,
        moves: moves.trim() || null,
        message: message.trim(),
      });

      if (error) {
        toast.error('Could not save request', { description: error.message });
        return;
      }

      setSubmitted(true);
      toast.success('Request submitted!', {
        description: 'Thank you — your feedback was saved.',
      });
    } catch (err) {
      toast.error('Could not save request', {
        description: err instanceof Error ? err.message : 'Unexpected error',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-[1160px] px-3 py-7 pb-10 sm:px-6 sm:py-9">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href="/"
            className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[#707970] hover:text-[#303A34]"
          >
            <ArrowLeft size={15} />
            Openings
          </Link>
          <h1 className="text-3xl font-bold tracking-tight text-[#303A34] sm:text-4xl">
            Reviews & Requests
          </h1>
          <p className="mt-2 max-w-[660px] text-[15px] text-[#707970]">
            Share a review, send feedback, or request a new opening / variation.
            You can save the request in-app or send it directly to Gmail.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.35fr_0.85fr]">
        {/* Left: Form */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-[18px] border border-[#E3E0D7] bg-white p-6 shadow-[0_2px_10px_rgba(48,58,52,0.05)]"
        >
          {submitted ? (
            <div className="flex flex-col items-center py-8 text-center">
              <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[#829580]/15 text-[#4f644d]">
                <CheckCircle2 size={28} />
              </div>
              <h2 className="mt-4 text-xl font-bold text-[#303A34]">
                Request saved!
              </h2>
              <p className="mt-2 max-w-sm text-sm text-[#707970]">
                Thanks for helping improve Move Theory. You can also send a copy
                to Gmail if you want a direct reply.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <a
                  href={gmailLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-[10px] border border-[#B96852] bg-[#B96852] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#A65340]"
                >
                  <Mail size={15} />
                  Also open in Gmail
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setMessage('');
                    setMoves('');
                    setVariationName('');
                    setOpeningName('');
                  }}
                  className="inline-flex items-center gap-2 rounded-[10px] border border-[#E3E0D7] bg-white px-4 py-2.5 text-sm font-semibold text-[#303A34] hover:bg-[#EAECE5]"
                >
                  Send another
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitDirect} className="flex flex-col gap-4">
              {/* Category */}
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#707970]">
                  What would you like to send?
                </label>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {CATEGORIES.map((c) => {
                    const active = category === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setCategory(c.id);
                          setSubmitted(false);
                        }}
                        className={`flex flex-col items-start rounded-xl border px-3.5 py-3 text-left transition-colors ${
                          active
                            ? 'border-[#B96852] bg-[#B96852]/8'
                            : 'border-[#E3E0D7] bg-[#F6F4EE] hover:bg-[#EAECE5]'
                        }`}
                      >
                        <span
                          className={`text-sm font-bold ${
                            active ? 'text-[#B96852]' : 'text-[#303A34]'
                          }`}
                        >
                          {c.label}
                        </span>
                        <span className="mt-0.5 text-xs text-[#707970]">
                          {c.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Review rating */}
              {category === 'review' && (
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[#707970]">
                    Rating
                  </label>
                  <div className="mt-2 flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-label={`${star} star${star === 1 ? '' : 's'}`}
                        className="rounded-lg p-1 transition-transform hover:scale-110"
                      >
                        <Star
                          size={24}
                          className={
                            star <= rating
                              ? 'fill-[#D8AD65] text-[#D8AD65]'
                              : 'text-[#E3E0D7]'
                          }
                        />
                      </button>
                    ))}
                    <span className="ml-1 text-sm font-semibold text-[#303A34]">
                      {rating}/5
                    </span>
                  </div>
                </div>
              )}

              {/* New variation fields */}
              {category === 'new-variation' && (
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <label
                      htmlFor="fb-opening-search"
                      className="text-[11px] font-bold uppercase tracking-wider text-[#707970]"
                    >
                      Search openings
                    </label>
                    <input
                      id="fb-opening-search"
                      type="search"
                      value={openingSearch}
                      onChange={(e) => setOpeningSearch(e.target.value)}
                      placeholder={`Search ${OPENINGS.length} openings — e.g. Najdorf, French, London…`}
                      className="w-full rounded-[10px] border border-[#E3E0D7] bg-white px-3 py-2.5 text-[13px] text-[#303A34] outline-none focus:border-[#B96852] focus:ring-2 focus:ring-[#B96852]/20"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="fb-opening"
                      className="text-[11px] font-bold uppercase tracking-wider text-[#707970]"
                    >
                      Existing opening
                    </label>
                    <select
                      id="fb-opening"
                      value={openingId}
                      onChange={(e) => setOpeningId(e.target.value)}
                      className="w-full rounded-[10px] border border-[#E3E0D7] bg-white px-3 py-2.5 text-[13px] font-semibold text-[#303A34] outline-none focus:border-[#B96852]"
                    >
                      <option value="">Choose an opening…</option>
                      {openingOptions.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name} ({o.side})
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-[#707970]">
                      Showing {openingOptions.length} of {OPENINGS.length}
                      {openingSearch.trim()
                        ? ' matches'
                        : ' — type above to narrow'}
                    </p>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="fb-variation"
                      className="text-[11px] font-bold uppercase tracking-wider text-[#707970]"
                    >
                      Variation / line name
                    </label>
                    <input
                      id="fb-variation"
                      value={variationName}
                      onChange={(e) => setVariationName(e.target.value)}
                      placeholder="e.g. Marshall Attack, ...e5 line"
                      className="w-full rounded-[10px] border border-[#E3E0D7] bg-white px-3 py-2.5 text-[13px] text-[#303A34] outline-none focus:border-[#B96852]"
                    />
                  </div>
                </div>
              )}

              {/* New opening fields */}
              {category === 'new-opening' && (
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="fb-new-opening"
                      className="text-[11px] font-bold uppercase tracking-wider text-[#707970]"
                    >
                      Opening name
                    </label>
                    <input
                      id="fb-new-opening"
                      value={openingName}
                      onChange={(e) => setOpeningName(e.target.value)}
                      placeholder="e.g. Benko Gambit, Scotch Game"
                      className="w-full rounded-[10px] border border-[#E3E0D7] bg-white px-3 py-2.5 text-[13px] text-[#303A34] outline-none focus:border-[#B96852]"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="fb-side"
                      className="text-[11px] font-bold uppercase tracking-wider text-[#707970]"
                    >
                      Side
                    </label>
                    <select
                      id="fb-side"
                      value={side}
                      onChange={(e) =>
                        setSide(e.target.value as 'white' | 'black' | 'both')
                      }
                      className="w-full rounded-[10px] border border-[#E3E0D7] bg-white px-3 py-2.5 text-[13px] font-semibold text-[#303A34] outline-none focus:border-[#B96852]"
                    >
                      <option value="white">White</option>
                      <option value="black">Black</option>
                      <option value="both">Both</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Moves optional */}
              {(category === 'new-opening' ||
                category === 'new-variation' ||
                category === 'feedback') && (
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="fb-moves"
                    className="text-[11px] font-bold uppercase tracking-wider text-[#707970]"
                  >
                    Suggested moves / PGN (optional)
                  </label>
                  <input
                    id="fb-moves"
                    value={moves}
                    onChange={(e) => setMoves(e.target.value)}
                    placeholder="e.g. 1. d4 Nf6 2. c4 g6 3. Nc3 Bg7"
                    className="w-full rounded-[10px] border border-[#E3E0D7] bg-white px-3 py-2.5 font-mono text-[13px] text-[#303A34] outline-none focus:border-[#B96852]"
                  />
                </div>
              )}

              {/* Message */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="fb-message"
                  className="text-[11px] font-bold uppercase tracking-wider text-[#707970]"
                >
                  {category === 'review' ? 'Your review' : 'Message'}
                </label>
                <textarea
                  id="fb-message"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={
                    category === 'review'
                      ? 'What do you like about Move Theory? What could be better?'
                      : category === 'new-variation'
                      ? 'Describe the variation and why it would help your repertoire…'
                      : 'Tell us what you need or what went wrong…'
                  }
                  className="w-full resize-y rounded-[10px] border border-[#E3E0D7] bg-white px-3.5 py-3 text-[13.5px] text-[#303A34] outline-none focus:border-[#B96852] focus:ring-2 focus:ring-[#B96852]/20"
                  required
                />
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 rounded-[10px] border border-[#B96852] bg-[#B96852] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_6px_16px_rgba(185,104,82,0.22)] transition-colors hover:bg-[#A65340] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send size={15} />
                  {submitting ? 'Submitting…' : 'Submit in-app'}
                </button>

                <a
                  href={gmailLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-[10px] border border-[#E3E0D7] bg-white px-4 py-2.5 text-sm font-semibold text-[#303A34] transition-colors hover:bg-[#EAECE5]"
                >
                  <Mail size={15} />
                  Send via Gmail
                </a>

                <a
                  href={mailtoLink}
                  className="inline-flex items-center justify-center gap-2 rounded-[10px] border border-[#E3E0D7] bg-white px-4 py-2.5 text-sm font-semibold text-[#303A34] transition-colors hover:bg-[#EAECE5]"
                >
                  <ExternalLink size={14} />
                  Default mail app
                </a>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center justify-center gap-2 rounded-[10px] border border-[#E3E0D7] bg-white px-4 py-2.5 text-sm font-semibold text-[#303A34] transition-colors hover:bg-[#EAECE5]"
                >
                  {copied ? <Check size={15} /> : <Copy size={15} />}
                  {copied ? 'Copied' : 'Copy message'}
                </button>
              </div>

              <p className="flex items-start gap-1.5 text-xs text-[#707970]">
                <AlertCircle size={14} className="mt-0.5 shrink-0" />
                Submitting in-app stores your request in Supabase. Use Gmail if
                you want a direct reply thread.
              </p>
            </form>
          )}
        </motion.section>

        {/* Right: Contact cards */}
        <aside className="flex flex-col gap-4">
          <div className="rounded-[18px] border border-[#E3E0D7] bg-white p-5 shadow-[0_2px_10px_rgba(48,58,52,0.05)]">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#B96852]">
              <MessageSquareHeart size={14} />
              Contact & socials
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#707970]">
              Prefer email or a direct message? Reach out anytime.
            </p>

            <div className="mt-4 flex flex-col gap-2.5">
              {CONTACT.links.map((link) => (
                <a
                  key={link.id}
                  href={link.href}
                  target={link.href.startsWith('http') ? '_blank' : undefined}
                  rel={link.href.startsWith('http') ? 'noreferrer' : undefined}
                  className="group flex items-start justify-between gap-3 rounded-xl border border-[#E3E0D7] bg-[#F6F4EE] px-3.5 py-3 transition-colors hover:border-[#B96852]/45 hover:bg-white"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#303A34]">
                      {link.label}
                    </div>
                    <div className="truncate text-xs font-medium text-[#B96852]">
                      {link.handle}
                    </div>
                    <div className="mt-0.5 text-[11.5px] text-[#707970]">
                      {link.description}
                    </div>
                  </div>
                  <ExternalLink
                    size={15}
                    className="mt-0.5 shrink-0 text-[#707970] transition-colors group-hover:text-[#B96852]"
                  />
                </a>
              ))}
            </div>
          </div>

          <div className="rounded-[18px] border border-[#D8AD65]/50 bg-[#FBF5E8] p-5">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#8a6a2f]">
              <Sparkles size={14} />
              Quick tips
            </div>
            <ul className="mt-2.5 flex flex-col gap-2 text-xs leading-relaxed text-[#707970]">
              <li className="flex items-start gap-2">
                <BookOpen size={14} className="mt-0.5 shrink-0 text-[#8a6a2f]" />
                <span>
                  For a <strong className="text-[#303A34]">new opening</strong>,
                  include the opening name, side (White/Black), and 1–2 main
                  lines if you know them.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Layers size={14} className="mt-0.5 shrink-0 text-[#8a6a2f]" />
                <span>
                  For a <strong className="text-[#303A34]">new variation</strong>,
                  select the existing opening and describe the defence (e.g.
                  &ldquo;vs ...e5&rdquo; or &ldquo;Exchange line&rdquo;).
                </span>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </main>
  );
}