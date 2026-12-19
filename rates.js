// All prices of the calculator in one place. Change a number here — the page recalculates with it.
// Money is in US dollars.

// Voice-over (TTS): 1 character = 1 credit
export const VOICE = [
  { id: 'cartesia',   name: 'Cartesia',   perChar: 5 / 100_000, note: '$5 за 100k символів' },
  { id: 'elevenlabs', name: 'ElevenLabs', perChar: 5 / 40_000,  note: '$5 за 40k символів' },
];
// average speech pace, used to turn a script into seconds (≈ 135 words per minute)
export const CHARS_PER_SECOND = 14;

// Video generation, paid in the service's own credits
export const VIDEO = [
  { id: 'higgsfield', name: 'Higgsfield', perCredit: 1 / 21,     note: '$1 = 21 кред.',     quick: [21, 42, 105] },
  // Kling: average of the Premier subscription (18K credits for $181.99) and the $50 top-up (3500 credits)
  { id: 'kling',      name: 'Kling AI',   perCredit: (181.99 / 18_000 + 50 / 3_500) / 2, note: '≈ $1.22 за 100 кред.', quick: [135, 180, 360] },
];

// Lip sync — the services of our Punch LipSync app. No per-second guesses: the real price differs (fps, rounding,
// settling later), so we type what the job really cost.
//   unit 'credit' — the service's credits (sync: 1 credit = $0.01, the app shows what a job really cost; LipDub: 1 credit = $1.2)
//   unit 'usd'    — just type the dollars
export const LIPSYNC = [
  { id: 'veed-usd',     prov: 'VEED',   name: 'VEED',            unit: 'usd', note: 'сума в $' },
  { id: 'sync-credits', prov: 'sync',   name: 'кредити sync',    unit: 'credit', perCredit: 0.01, note: '1 кред. = $0.01' },
  { id: 'sync-usd',     prov: 'sync',   name: 'sync',            unit: 'usd', note: 'сума в $' },
  { id: 'other',        prov: '',       name: 'Інше',            unit: 'usd', note: 'сума в $' },
  { id: 'lipdub',       prov: 'LipDub', name: 'LipDub',          unit: 'usd', note: 'сума в $' },
  { id: 'lipdub-credits', prov: 'LipDub', name: 'кредити LipDub', unit: 'credit', perCredit: 1.2, note: '1 кред. = $1.2' },
];
// the name in the report and the summary: provider + model, without saying the provider twice
export const lipLabel = (m) => (m.prov && !m.name.includes(m.prov) ? `${m.prov} ${m.name}` : m.name);
