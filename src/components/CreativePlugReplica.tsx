import { useState, type FormEvent } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Instagram,
  MapPin,
  Monitor,
  Play,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { ImageProvenanceBadge } from './ImageProvenanceBadge';

interface CreativePlugReplicaProps {
  logoSvg: string;
  artworkModeLabel: string;
}

interface CalendarEvent {
  day: number;
  title: string;
  time: string;
  location: string;
}

const DEC_2026_EVENTS: Record<number, CalendarEvent> = {
  5: {
    day: 5,
    title: 'Open Studio Lighting & Editorial Lab',
    time: '12:00 – 16:00',
    location: 'Unit 3, Capitol Centre, Cardiff',
  },
  12: {
    day: 12,
    title: 'Shade of Beauty · Community Panel & Q&A',
    time: '14:00 – 17:30',
    location: 'The Creative Plug Gallery, CF10 2HQ',
  },
  19: {
    day: 19,
    title: 'The Creative Plug Cymru Winter Showcase',
    time: '18:00 – 21:00',
    location: 'Unit 3 Queen St, Capitol Centre',
  },
};

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

export function CreativePlugReplica({
  logoSvg,
  artworkModeLabel,
}: CreativePlugReplicaProps) {
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [showDonatePanel, setShowDonatePanel] = useState(false);
  const [pledgeAmount, setPledgeAmount] = useState<number>(25);
  const [pledgeConfirmed, setPledgeConfirmed] = useState(false);
  const [reelPlaying, setReelPlaying] = useState(false);

  // Interactive calendar state (defaults to December 2026 matching sharonkostini.com)
  const [calYear, setCalYear] = useState(2026);
  const [calMonth, setCalMonth] = useState(11); // 0-indexed -> 11 = December
  const [selectedDay, setSelectedDay] = useState<number | null>(12);

  // Contact form state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [contactSubmitted, setContactSubmitted] = useState(false);

  // Newsletter state
  const [newsEmail, setNewsEmail] = useState('');
  const [newsSubscribed, setNewsSubscribed] = useState(false);
  const [footerEmail, setFooterEmail] = useState('');
  const [footerSubscribed, setFooterSubscribed] = useState(false);

  const firstDayOfMonth = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const calendarCells: Array<number | null> = [
    ...Array.from({ length: firstDayOfMonth }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (calendarCells.length % 7 !== 0) {
    calendarCells.push(null);
  }

  const isDec2026 = calYear === 2026 && calMonth === 11;
  const activeEvent =
    isDec2026 && selectedDay ? DEC_2026_EVENTS[selectedDay] ?? null : null;

  const shiftMonth = (delta: number) => {
    const next = new Date(calYear, calMonth + delta, 1);
    setCalYear(next.getFullYear());
    setCalMonth(next.getMonth());
    setSelectedDay(null);
  };

  const handleContactSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !email.trim()) return;
    setContactSubmitted(true);
    setFirstName('');
    setLastName('');
    setEmail('');
    setMessage('');
  };

  const handleNewsSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newsEmail.trim()) return;
    setNewsSubscribed(true);
    setNewsEmail('');
  };

  const handleFooterSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!footerEmail.trim()) return;
    setFooterSubscribed(true);
    setFooterEmail('');
  };

  const isMobile = viewport === 'mobile';

  return (
    <div
      data-testid="creative-plug-replica"
      className="flex-1 min-h-0 flex flex-col items-center overflow-hidden bg-[#E5E7EB] p-3 lg:p-5"
    >
      {/* Browser Mockup Frame */}
      <div
        className={`flex flex-col flex-1 min-h-0 bg-white border border-[#D1D5DB] rounded-lg shadow-sm overflow-hidden transition-[width] duration-200 ${
          isMobile ? 'w-[390px] max-w-full' : 'w-full max-w-[1060px]'
        }`}
      >
        {/* Minimal Browser Chrome Bar */}
        <div className="h-9 px-3 bg-[#F6F7F8] border-b border-[#E4E6E8] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D1D5DB]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#D1D5DB]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#D1D5DB]" />
          </div>

          <div className="flex-1 max-w-md mx-2 px-2.5 py-1 bg-white border border-[#E4E6E8] rounded text-[11px] font-mono text-[#5A6570] truncate text-center">
            sharonkostini.com/the-creative-plug-1
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <span className="hidden xl:inline text-[10px] font-mono text-[#68737D] mr-1.5">
              {artworkModeLabel}
            </span>
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              aria-label="Desktop website preview"
              aria-pressed={!isMobile}
              data-testid="replica-desktop-btn"
              className={`p-1 rounded transition-colors ${
                !isMobile
                  ? 'bg-white text-[#11181C] shadow-xs'
                  : 'text-[#68737D] hover:text-[#11181C]'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              aria-label="Mobile website preview"
              aria-pressed={isMobile}
              data-testid="replica-mobile-btn"
              className={`p-1 rounded transition-colors ${
                isMobile
                  ? 'bg-white text-[#11181C] shadow-xs'
                  : 'text-[#68737D] hover:text-[#11181C]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable Replicated Page Body */}
        <div className="flex-1 overflow-y-auto bg-white text-[#111111]">
          {/* 1. Sharon Kostini Minimal Editorial Header */}
          <div className="border-b border-[#EFECE7] px-5 sm:px-8 py-4 flex items-center justify-between gap-4 bg-white sticky top-0 z-20">
            <div className="flex items-center gap-2.5 shrink-0">
              <div
                data-testid="replica-live-logo"
                className="strata-svg-stage w-16 h-12 shrink-0"
                dangerouslySetInnerHTML={{ __html: logoSvg }}
              />
            </div>

            {!isMobile && (
              <nav
                aria-label="Sharon Kostini site navigation"
                className="hidden sm:flex items-center gap-5 text-[12px] tracking-[0.04em] text-[#262626]"
              >
                <a href="#cp-pledge" className="hover:text-[#9E5A27] transition-colors">
                  Shade of Beauty
                </a>
                <a href="#cp-collage" className="hover:text-[#9E5A27] transition-colors">
                  Visual Portfolio
                </a>
                <a href="#cp-events" className="hover:text-[#9E5A27] transition-colors">
                  Events
                </a>
                <a
                  href="#cp-top"
                  className="text-[#111111] font-medium border-b border-[#111111] pb-0.5"
                >
                  The Creative Plug
                </a>
                <a href="#cp-contact" className="hover:text-[#9E5A27] transition-colors">
                  About
                </a>
                <span className="text-[#262626] ml-1" aria-label="Instagram">
                  <Instagram className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </nav>
            )}
          </div>

          <div className="px-5 sm:px-10 pt-3 max-w-[960px] mx-auto">
            <ImageProvenanceBadge kind="unverified-photo" />
            <p className="mt-1 text-[10px] text-[#68645E]">
              These documentary-style gallery images are not authenticated originals; creator, capture date and licence are not established in the repository.
            </p>
          </div>

          {/* 2. Asymmetric Editorial Gallery Collage + Notebook Rules */}
          <section
            id="cp-top"
            className="px-5 sm:px-10 pt-8 pb-10 max-w-[960px] mx-auto"
          >
            <div
              id="cp-collage"
              className={`grid gap-6 items-start ${
                isMobile ? 'grid-cols-1' : 'grid-cols-12'
              }`}
            >
              {/* Left Tall Dancer Portrait */}
              <div className={isMobile ? '' : 'col-span-5'}>
                <div className="overflow-hidden bg-[#F5F2ED]">
                  <img
                    src="/assets/sharon/dancer-jump.jpg"
                    alt="Dancer leaping inside The Creative Plug gallery space in Cardiff"
                    className="w-full aspect-[3/4] object-cover"
                  />
                </div>
              </div>

              {/* Right Column: Lined Editorial Quote + Gallery Wall Photo */}
              <div
                className={`space-y-6 ${isMobile ? '' : 'col-span-7 pt-2'}`}
              >
                {/* Notebook-ruled editorial mission block */}
                <div
                  className="px-5 py-6 border border-[#EAE5DC] bg-[#FDFCFA]"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(to bottom, transparent 0px, transparent 27px, #E8E2D8 28px)',
                  }}
                >
                  <p className="font-serif italic text-[15px] leading-[28px] text-[#1E1C1A]">
                    The Creative Plug is a vibrant community hub founded by Sharon Kostini in Cardiff — built by creatives, for creatives, celebrating bold artistic voices across Wales.
                  </p>
                </div>

                {/* Visitors admiring framed gallery works */}
                <div className="overflow-hidden bg-[#F5F2ED]">
                  <img
                    src="/assets/sharon/gallery-wall.jpg"
                    alt="Visitors viewing framed exhibition prints on The Creative Plug gallery wall"
                    className="w-full aspect-[4/3] object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Second Staggered Collage Row: Entrance + Creative Plug Badge + Studio Shoot */}
            <div
              className={`grid gap-5 mt-6 items-center ${
                isMobile ? 'grid-cols-1' : 'grid-cols-12'
              }`}
            >
              <div className={isMobile ? '' : 'col-span-4'}>
                <img
                  src="/assets/sharon/gallery-entrance.jpg"
                  alt="The Creative Plug Cymru gallery entrance at Capitol Centre Cardiff"
                  className="w-full aspect-[4/3] object-cover bg-[#F5F2ED]"
                />
              </div>

              <div
                className={`flex flex-col items-center justify-center p-4 bg-[#FAF7F2] border border-[#EFEAE0] ${
                  isMobile ? '' : 'col-span-4'
                }`}
              >
                <img
                  src="/assets/sharon/creative-plug-badge.png"
                  alt="The Creative Plug — By Creatives For Creatives official emblem"
                  className="w-40 h-40 object-contain"
                />
              </div>

              <div className={isMobile ? '' : 'col-span-4'}>
                <img
                  src="/assets/sharon/studio-shoot.jpg"
                  alt="Editorial softbox photoshoot inside Sharon Kostini's studio"
                  className="w-full aspect-[4/3] object-cover bg-[#F5F2ED]"
                />
              </div>
            </div>

            {/* Second Notebook-Ruled Community Caption */}
            <div
              className="mt-6 px-6 py-5 border border-[#EAE5DC] bg-[#FDFCFA]"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(to bottom, transparent 0px, transparent 27px, #E8E2D8 28px)',
              }}
            >
              <p className="font-serif italic text-[14px] leading-[28px] text-[#2A2724]">
                From the Wánjù Exhibition and fashion editorials to intimate community talks, studio lighting labs, and mentorship — creating open, welcoming space for underrepresented Welsh creatives.
              </p>
            </div>
          </section>

          {/* 3. OUR PLEDGE & Donate Block */}
          <section
            id="cp-pledge"
            className="border-y border-[#EFECE7] bg-[#FAF7F2] px-5 sm:px-10 py-11"
          >
            <div className="max-w-[640px] mx-auto text-center">
              <p className="text-[11px] font-semibold tracking-[0.22em] text-[#9E5A27] uppercase">
                Our Pledge
              </p>
              <h2 className="font-serif text-2xl sm:text-[28px] text-[#111111] mt-2">
                By Creatives, For Creatives.
              </h2>
              <p className="text-[13.5px] leading-relaxed text-[#4A4641] mt-3">
                Every contribution supports free workshops, studio equipment access, exhibition curation, and youth creative programmes hosted at Unit 3, Capitol Centre in Cardiff.
              </p>

              <div className="mt-5 flex items-center justify-center">
                <button
                  type="button"
                  data-testid="replica-donate-btn"
                  onClick={() => {
                    setShowDonatePanel((prev) => !prev);
                    setPledgeConfirmed(false);
                  }}
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#111111] hover:bg-[#9E5A27] text-white text-xs font-medium tracking-[0.14em] uppercase transition-colors"
                >
                  <Heart className="w-3.5 h-3.5" aria-hidden="true" />
                  Donate
                </button>
              </div>

              {showDonatePanel && (
                <div className="mt-5 p-4 bg-white border border-[#E4DDD2] text-left max-w-md mx-auto">
                  {pledgeConfirmed ? (
                    <div className="flex items-center gap-2 text-xs text-[#1C381D] font-medium">
                      <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                      Thank you! Your £{pledgeAmount} Creative Plug Cymru pledge preview was recorded.
                    </div>
                  ) : (
                    <>
                      <p className="text-xs font-medium text-[#111111] mb-2.5">
                        Select community support tier:
                      </p>
                      <div className="grid grid-cols-3 gap-2 mb-3">
                        {[10, 25, 50].map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => setPledgeAmount(amt)}
                            className={`py-1.5 text-xs font-mono border transition-colors ${
                              pledgeAmount === amt
                                ? 'bg-[#9E5A27] text-white border-[#9E5A27]'
                                : 'bg-[#FAF7F2] text-[#111111] border-[#DDD5C9]'
                            }`}
                          >
                            £{amt}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setPledgeConfirmed(true)}
                        className="w-full py-2 bg-[#111111] text-white text-xs font-medium tracking-wider uppercase hover:bg-[#2B2B2B]"
                      >
                        Confirm £{pledgeAmount} Pledge Preview
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* 4. The Creative Plug Cymru Feature + Gallery Reel Preview */}
          <section className="px-5 sm:px-10 py-11 max-w-[960px] mx-auto">
            <div
              className={`grid gap-7 items-center ${
                isMobile ? 'grid-cols-1' : 'grid-cols-12'
              }`}
            >
              <div className={isMobile ? '' : 'col-span-7'}>
                <div className="relative overflow-hidden bg-[#141210] aspect-video group">
                  <img
                    src="/assets/sharon/gallery-talk.jpg"
                    alt="The Creative Plug Cymru gallery talk and community workshop"
                    className={`w-full h-full object-cover transition-all duration-300 ${
                      reelPlaying ? 'opacity-40 scale-105' : 'opacity-85 group-hover:scale-102'
                    }`}
                  />
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
                    {reelPlaying ? (
                      <div className="bg-black/75 border border-white/20 px-5 py-4 max-w-sm text-white">
                        <div className="flex items-center justify-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#D6B46C] mb-1.5">
                          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                          Gallery Reel · Cardiff
                        </div>
                        <p className="font-serif text-sm leading-relaxed">
                          “Wánjù Exhibition · Alienated Magazine Wales · 20+ Creative Plug Cymru Sessions since October 2022.”
                        </p>
                        <button
                          type="button"
                          onClick={() => setReelPlaying(false)}
                          className="mt-3 px-3 py-1 text-[11px] uppercase tracking-wider border border-white/40 hover:bg-white hover:text-black transition-colors"
                        >
                          Close Preview
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setReelPlaying(true)}
                        aria-label="Play The Creative Plug Cymru exhibition highlight preview"
                        className="w-12 h-12 rounded-full bg-white/90 hover:bg-white text-[#111111] flex items-center justify-center shadow-md transition-transform hover:scale-105"
                      >
                        <Play className="w-5 h-5 ml-0.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className={`space-y-3 ${isMobile ? '' : 'col-span-5'}`}>
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#9E5A27] font-semibold">
                  Est. October 2022
                </p>
                <h2 className="font-serif text-2xl text-[#111111] leading-snug">
                  The Creative Plug Cymru
                </h2>
                <p className="text-[13px] leading-relaxed text-[#4A4641]">
                  Since launching in <strong>October 2022</strong>, The Creative Plug has hosted <strong>20+ diverse events and workshops</strong> across photography, styling, fashion direction, and community dialogue in Cardiff.
                </p>
                <div className="pt-1 flex items-start gap-2 text-xs text-[#5C564F]">
                  <MapPin className="w-3.5 h-3.5 text-[#9E5A27] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Unit 3 Queen St, Capitol Centre, Cardiff CF10 2HQ</span>
                </div>
              </div>
            </div>
          </section>

          {/* 5. Upcoming Events · Interactive December 2026 Calendar */}
          <section
            id="cp-events"
            className="border-t border-[#EFECE7] px-5 sm:px-10 py-11 max-w-[960px] mx-auto"
          >
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
              <div>
                <h2 className="font-serif text-2xl sm:text-[28px] text-[#111111]">
                  Upcoming events.
                </h2>
                <p className="text-xs text-[#6B655E] mt-1">
                  Click any highlighted date to inspect workshop &amp; gallery details.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  aria-label="Previous month"
                  className="p-1.5 border border-[#E4DDD2] hover:bg-[#FAF7F2] text-[#111111]"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <span
                  data-testid="replica-calendar-month"
                  className="min-w-[132px] text-center text-xs font-semibold uppercase tracking-[0.14em] text-[#111111]"
                >
                  {MONTH_NAMES[calMonth]} {calYear}
                </span>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  aria-label="Next month"
                  className="p-1.5 border border-[#E4DDD2] hover:bg-[#FAF7F2] text-[#111111]"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="border border-[#E6E1D8] bg-white">
              <div className="grid grid-cols-7 border-b border-[#E6E1D8] bg-[#FAF7F2]">
                {WEEKDAYS.map((day) => (
                  <div
                    key={day}
                    className="py-2 text-center text-[10px] font-semibold tracking-[0.14em] text-[#6B655E]"
                  >
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 divide-x divide-y divide-[#EFECE7]">
                {calendarCells.map((day, idx) => {
                  const hasEvent = Boolean(day && isDec2026 && DEC_2026_EVENTS[day]);
                  const isSelected = Boolean(day && selectedDay === day);
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!day}
                      onClick={() => day && setSelectedDay(day)}
                      className={`h-14 sm:h-16 p-1.5 text-left align-top transition-colors relative ${
                        !day
                          ? 'bg-[#FCFBF9] cursor-default'
                          : isSelected
                            ? 'bg-[#9E5A27] text-white'
                            : hasEvent
                              ? 'bg-[#FAF3EC] hover:bg-[#F3E5D7] text-[#111111]'
                              : 'bg-white hover:bg-[#FAF7F2] text-[#262626]'
                      }`}
                    >
                      {day && (
                        <>
                          <span className="text-[11px] font-mono tabular-nums">
                            {day}
                          </span>
                          {hasEvent && (
                            <span
                              className={`block mt-1 text-[9px] font-medium leading-tight truncate ${
                                isSelected ? 'text-white/90' : 'text-[#9E5A27]'
                              }`}
                            >
                              {DEC_2026_EVENTS[day].title.split(' ')[0]} · Plug
                            </span>
                          )}
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeEvent && (
              <div
                data-testid="replica-event-detail"
                className="mt-3 p-3.5 bg-[#FAF7F2] border border-[#E5D5C3] flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-[#9E5A27] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="font-semibold text-[#111111]">{activeEvent.title}</div>
                    <div className="text-[#5C564F] mt-0.5">
                      December {activeEvent.day}, 2026 · {activeEvent.time} · {activeEvent.location}
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#9E5A27] font-semibold">
                  Free Community RSVP
                </span>
              </div>
            )}
          </section>

          {/* 6. Get in Touch Interactive Form + Portrait */}
          <section
            id="cp-contact"
            className="border-t border-[#EFECE7] px-5 sm:px-10 py-11 max-w-[960px] mx-auto"
          >
            <div
              className={`grid gap-8 items-start ${
                isMobile ? 'grid-cols-1' : 'grid-cols-12'
              }`}
            >
              <div className={isMobile ? '' : 'col-span-7'}>
                <h2 className="font-serif text-2xl sm:text-[28px] text-[#111111]">
                  Get in touch.
                </h2>
                <p className="text-xs text-[#5C564F] mt-1.5 mb-5">
                  For exhibition commissions, studio bookings, or Creative Plug Cymru collaborations.
                </p>

                {contactSubmitted ? (
                  <div
                    data-testid="replica-contact-success"
                    className="p-4 bg-[#FAF7F2] border border-[#9E5A27]/40 text-xs text-[#111111] flex items-center gap-2"
                  >
                    <Check className="w-4 h-4 text-[#9E5A27] shrink-0" aria-hidden="true" />
                    Message received in studio preview — Sharon Kostini&apos;s team responds Mon–Fri, 11am–6pm.
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} className="space-y-3.5">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="cp-first-name"
                          className="block text-[11px] text-[#5C564F] mb-1"
                        >
                          First Name (required)
                        </label>
                        <input
                          id="cp-first-name"
                          type="text"
                          required
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          className="w-full h-9 px-2.5 text-xs border border-[#D4CEC4] bg-white focus:outline-none focus:border-[#9E5A27]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="cp-last-name"
                          className="block text-[11px] text-[#5C564F] mb-1"
                        >
                          Last Name
                        </label>
                        <input
                          id="cp-last-name"
                          type="text"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          className="w-full h-9 px-2.5 text-xs border border-[#D4CEC4] bg-white focus:outline-none focus:border-[#9E5A27]"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="cp-email"
                        className="block text-[11px] text-[#5C564F] mb-1"
                      >
                        Email (required)
                      </label>
                      <input
                        id="cp-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full h-9 px-2.5 text-xs border border-[#D4CEC4] bg-white focus:outline-none focus:border-[#9E5A27]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cp-message"
                        className="block text-[11px] text-[#5C564F] mb-1"
                      >
                        Message
                      </label>
                      <textarea
                        id="cp-message"
                        rows={3}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        className="w-full p-2.5 text-xs border border-[#D4CEC4] bg-white focus:outline-none focus:border-[#9E5A27] resize-none"
                      />
                    </div>

                    <button
                      type="submit"
                      className="px-6 py-2.5 bg-[#111111] hover:bg-[#9E5A27] text-white text-xs font-medium tracking-[0.14em] uppercase transition-colors"
                    >
                      Send
                    </button>
                  </form>
                )}
              </div>

              <div className={isMobile ? '' : 'col-span-5'}>
                <img
                  src="/assets/sharon/studio-shoot.jpg"
                  alt="Sharon Kostini studio editorial production"
                  className="w-full aspect-[4/5] object-cover bg-[#F5F2ED]"
                />
              </div>
            </div>
          </section>

          {/* 7. Subscribe to Our Newsletter Banner over Real Workshop Photo */}
          <section className="relative overflow-hidden py-14 px-5 sm:px-10 text-center text-white">
            <img
              src="/assets/sharon/gallery-talk.jpg"
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/55" aria-hidden="true" />
            <div className="relative z-10 max-w-md mx-auto">
              <h2 className="font-serif text-2xl sm:text-[26px]">
                Subscribe to Our Newsletter
              </h2>
              <p className="text-xs text-white/85 mt-2">
                Receive exhibition invites, workshop drops, and open call announcements from Cardiff.
              </p>
              {newsSubscribed ? (
                <p className="mt-4 text-xs font-medium text-[#FAF7F2]">
                  Thank you — you&apos;re subscribed to The Creative Plug newsletter preview.
                </p>
              ) : (
                <form
                  onSubmit={handleNewsSubmit}
                  className="mt-5 flex flex-col sm:flex-row gap-2"
                >
                  <input
                    type="email"
                    required
                    placeholder="Email Address"
                    value={newsEmail}
                    onChange={(e) => setNewsEmail(e.target.value)}
                    aria-label="Newsletter email address"
                    className="flex-1 h-10 px-3 text-xs bg-white text-[#111111] placeholder:text-[#78716C] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="h-10 px-5 bg-[#9E5A27] hover:bg-[#84491E] text-white text-xs font-medium tracking-[0.12em] uppercase transition-colors shrink-0"
                  >
                    Sign Up
                  </button>
                </form>
              )}
            </div>
          </section>

          {/* 8. Signature Shade of Beauty Burnt Sienna Footer (#9E5A27) */}
          <footer className="bg-[#9E5A27] text-white px-5 sm:px-10 pt-11 pb-9">
            <div className="max-w-[920px] mx-auto">
              <div className="text-center pb-9 border-b border-white/20">
                <h2 className="font-serif text-2xl sm:text-[28px] tracking-tight">
                  Embrace your shade of beauty
                </h2>
                <p className="font-serif italic text-[13.5px] text-white/90 mt-2.5 max-w-xl mx-auto">
                  &lsquo;Together we are powerful, we are one we are all Shades of Beauty&rsquo; — Sharon Kostini
                </p>

                {footerSubscribed ? (
                  <p className="mt-4 text-xs text-white/95 font-medium">
                    Subscribed to Shade of Beauty updates.
                  </p>
                ) : (
                  <form
                    onSubmit={handleFooterSubmit}
                    className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-2 max-w-md mx-auto"
                  >
                    <input
                      type="email"
                      required
                      placeholder="Email Address"
                      value={footerEmail}
                      onChange={(e) => setFooterEmail(e.target.value)}
                      aria-label="Shade of Beauty footer email"
                      className="w-full sm:flex-1 h-9 px-3 text-xs bg-white text-[#111111] placeholder:text-[#78716C] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="w-full sm:w-auto h-9 px-5 bg-[#141210] hover:bg-black text-white text-xs font-medium tracking-[0.12em] uppercase transition-colors"
                    >
                      Join
                    </button>
                  </form>
                )}
              </div>

              <div
                className={`grid gap-6 pt-8 text-xs text-white/90 ${
                  isMobile ? 'grid-cols-1' : 'grid-cols-3'
                }`}
              >
                <div>
                  <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white mb-2">
                    Hours
                  </h3>
                  <p>Monday – Friday</p>
                  <p className="mt-0.5 text-white/80">11am – 6pm</p>
                </div>

                <div>
                  <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white mb-2">
                    Follow
                  </h3>
                  <p>@sharonkostini</p>
                  <p className="mt-0.5 text-white/80">The Creative Plug Cymru</p>
                  <p className="mt-0.5 text-white/80">Alienated Magazine Wales</p>
                </div>

                <div>
                  <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white mb-2">
                    Sharon Kostini
                  </h3>
                  <p>The Creative Plug Cymru</p>
                  <p className="mt-0.5 text-white/80">Unit 3 Queen St, Capitol Centre</p>
                  <p className="mt-0.5 text-white/80">Cardiff CF10 2HQ</p>
                  <p className="mt-1 underline underline-offset-2">
                    Sharonkostini@yahoo.co.uk
                  </p>
                </div>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
