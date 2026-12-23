import { FormEvent, useState } from 'react';
import { CheckCircle2, ChevronDown } from 'lucide-react';
import { PageRoute } from '../types/paper';

interface InfoPageProps {
  route: 'contact' | 'privacy' | 'terms' | 'copyright' | 'help';
  onNavigate: (route: PageRoute) => void;
}

const FAQ_ITEMS = [
  {
    q: 'Are the question papers listed here official PDFs?',
    a: 'No. Every entry in this frontend preview is clearly labelled DEMO and contains representative syllabus section outlines so you can test search, filtering, previewing, and local bookmarking.',
  },
  {
    q: 'Do I need an account to save papers?',
    a: 'No. Bookmarks and recent searches are saved directly in your browser using local storage. The Login button provides a DEMO session preview stored only on your device.',
  },
  {
    q: 'What happens when I submit a paper?',
    a: 'Because no backend server is connected yet, submissions stay inside your browser’s local Demo Queue on the Submit Paper page. No files are uploaded anywhere.',
  },
  {
    q: 'Which Andhra Pradesh streams are covered?',
    a: 'PAPERVAULT is structured for School (Classes 6–10 & SSC), Intermediate (BIEAP), Degree (AU, ANU, SVU), Engineering (JNTUK, JNTUA, AU), Diploma & Polytechnic (SBTET AP), and Postgraduate programs.',
  },
];

export function InfoPages({ route, onNavigate }: InfoPageProps) {
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactError, setContactError] = useState('');
  const [contactSent, setContactSent] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleContactSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
      setContactError('Please enter a valid email address.');
      return;
    }
    if (contactMessage.trim().length < 10) {
      setContactError('Please enter a short message (at least 10 characters).');
      return;
    }
    setContactError('');
    setContactSent(true);
    setContactEmail('');
    setContactMessage('');
  };

  if (route === 'contact') {
    return (
      <div className="bg-white py-10 md:py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <p className="text-xs font-medium text-[#0F766E]">Support & Feedback</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B1F3A] sm:text-4xl">
            Contact PAPERVAULT
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            Send suggestions about missing Andhra Pradesh boards, subjects, or
            accessibility feedback. This form runs in local DEMO mode and does
            not send emails to an external server.
          </p>

          <form
            onSubmit={handleContactSubmit}
            className="mt-8 space-y-4 rounded-2xl border border-slate-200 bg-[#F5F7FA]/60 p-6 sm:p-8"
            noValidate
          >
            <div>
              <label htmlFor="contact-email" className="block text-xs font-medium text-[#0B1F3A]">
                Email Address
              </label>
              <input
                id="contact-email"
                type="email"
                value={contactEmail}
                onChange={(e) => {
                  setContactEmail(e.target.value);
                  if (contactError) setContactError('');
                }}
                placeholder="you@example.com"
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-[#0B1F3A] focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20"
              />
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-xs font-medium text-[#0B1F3A]">
                Message
              </label>
              <textarea
                id="contact-message"
                rows={4}
                value={contactMessage}
                onChange={(e) => {
                  setContactMessage(e.target.value);
                  if (contactError) setContactError('');
                }}
                placeholder="Tell us which board, semester, or subject you would like added."
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B1F3A] focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20"
              />
            </div>

            {contactError && (
              <p className="text-xs font-medium text-red-700" role="alert">
                {contactError}
              </p>
            )}
            {contactSent && (
              <p className="flex items-center gap-2 text-xs font-medium text-[#0F766E]" role="status">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>DEMO confirmation: Message validated locally (not transmitted).</span>
              </p>
            )}

            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#0B1F3A] px-6 text-sm font-medium text-white transition-colors hover:bg-[#132C4E]"
            >
              Send Demo Message
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (route === 'help') {
    return (
      <div className="bg-white py-10 md:py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <p className="text-xs font-medium text-[#0F766E]">Help Center</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B1F3A] sm:text-4xl">
            Frequently Asked Questions
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            Quick guidance on searching, saving bookmarks, and using the DEMO
            contribution workflow.
          </p>

          <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="py-4">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 py-1 text-left font-display text-base font-semibold text-[#0B1F3A]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 pr-8 text-sm leading-relaxed text-slate-600">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="min-h-[42px] rounded-xl bg-[#0B1F3A] px-5 text-sm font-medium text-white hover:bg-[#132C4E]"
            >
              Browse Papers
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="min-h-[42px] rounded-xl border border-slate-200 px-5 text-sm font-medium text-[#0B1F3A] hover:bg-slate-50"
            >
              Contact Support
            </button>
          </div>
        </div>
      </div>
    );
  }

  const POLICY_COPY = {
    privacy: {
      kicker: 'Privacy Policy',
      title: 'Your Data Stays on Your Device',
      intro:
        'This frontend DEMO release does not run a remote database, analytics tracker, or ad network.',
      sections: [
        {
          heading: 'Local Browser Storage',
          body: 'Bookmarks, recent searches, DEMO login display name, and DEMO paper submissions are stored solely in your browser’s localStorage so they persist when you refresh this page.',
        },
        {
          heading: 'No Server Uploads',
          body: 'Selecting a filename on the Submit Paper page reads only the file’s name locally for preview purposes. No file bytes are transmitted or stored remotely.',
        },
      ],
    },
    terms: {
      kicker: 'Terms of Use',
      title: 'Using PAPERVAULT Responsibly',
      intro:
        'PAPERVAULT is provided as an educational discovery interface preview for Andhra Pradesh students.',
      sections: [
        {
          heading: 'Sample Content Notice',
          body: 'All listings labelled DEMO are representative layouts intended to illustrate how exams are organized. Always verify official examination schedules and syllabi through your respective board or university.',
        },
        {
          heading: 'Acceptable Contributions',
          body: 'When contributing metadata or future documents, avoid submitting personal phone numbers, hall ticket numbers, or copyrighted commercial study guides.',
        },
      ],
    },
    copyright: {
      kicker: 'Copyright Policy',
      title: 'Respecting Academic & Board Ownership',
      intro:
        'PAPERVAULT respects the intellectual property rights of education boards, universities, educators, and publishers.',
      sections: [
        {
          heading: 'Official Marks & Names',
          body: 'Names such as BSEAP, BIEAP, JNTUK, JNTUA, SBTET AP, Andhra University, Acharya Nagarjuna University, and Sri Venkateswara University are referenced strictly for educational categorization.',
        },
        {
          heading: 'Takedown & Corrections',
          body: 'Once verified documents are integrated in a future release, boards and rights holders will be able to request updates or removals through the Contact page.',
        },
      ],
    },
  }[route];

  return (
    <div className="bg-white py-10 md:py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <p className="text-xs font-medium text-[#0F766E]">{POLICY_COPY.kicker}</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B1F3A] sm:text-4xl">
          {POLICY_COPY.title}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          {POLICY_COPY.intro}
        </p>

        <div className="mt-8 space-y-6 border-t border-slate-200 pt-8">
          {POLICY_COPY.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                {section.heading}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {section.body}
              </p>
            </section>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="mt-10 min-h-[42px] rounded-xl border border-slate-200 px-5 text-sm font-medium text-[#0B1F3A] transition-colors hover:bg-slate-50"
        >
          Back to Home
        </button>
      </div>
    </div>
  );
}
