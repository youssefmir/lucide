# How Lucide writes

Every word a member reads in Lucide follows this page. Run each new piece of copy through the humanizer skill (`.claude/skills/humanizer/`) before you commit it, then check it against the list at the end.

The two accuracy rules of the project still come first: every figure is in `docs/FACTS.md`, every Alan service is in `docs/ALAN.md`.

## The voice

Lucide talks like a good GP who also works at Alan: sure of the facts, brief, warm, never alarmist. It sells Alan's care with confidence because the care is real: "Your glasses are €0 at Alan Shop."

## Prevention, not screening

Lucide is primary prevention: it helps members act on risk factors they can change, before any disease starts (WHO levels of prevention, `docs/FACTS.md` section 11). It never looks for a disease, and it never tests memory: screening people without symptoms is not recommended in France (HAS).

- Each check follows the same three beats: a factor you can change, a quick measure of where you stand, one action with the doctor to see and what Alan pays for.
- Name the factor and the action, not the hunt: "Clear the path before you trip", not "Find hazards in your home"; "Keep hearing conversations", not "Find out if you have hearing loss".
- "Test" names the tool (the hearing test), never the goal.
- Avoid: screen, detect, spot, early signs, find out if you have.

## Headlines and buttons

- Clear before clever. A headline says what the member gets: "Check what your watch can't, in 5 minutes." Keep wit for the hero, nowhere else.
- Specific beats short. "In 5 minutes" and "about 2 minutes, with headphones" do more than "quick".
- Titles come in two tones (the art direction): a grey line that sets the scene, a black line that answers it. "Your watch counts your steps. / Lucide checks the rest."
- A button is a verb plus its object, 2 or 3 words: "Start the check-up", "Start the hearing test", "Find an ENT on Alan Map". Never "Submit", "OK" or "Click here". "Next" is fine between sections.
- Drop "your" and "my" on buttons when they add nothing (Apple's writing guidelines).

Sources: [Apple HIG, writing](https://developer.apple.com/design/human-interface-guidelines/writing), [NN/g, UI copy](https://www.nngroup.com/articles/ui-copy/), [Copyhackers](https://copyhackers.com/).

## Sentences

- At most 25 words a sentence, and most of them shorter. Readers understand over 90 % of a 14-word sentence and under 10 % of a 43-word one ([GOV.UK](https://insidegovuk.blog.gov.uk/2014/08/04/sentence-length-why-25-words-is-our-limit/)).
- The most important point first.
- The member's words, not ours: "hear a conversation in a noisy restaurant", not "speech-in-noise intelligibility".
- The benefit first, the method second: "Find out how well you follow a conversation in noise. A 2-minute test with headphones."

## Health

- One main message per section, the one the member must remember ([CDC Clear Communication Index](https://www.cdc.gov/ccindex/)).
- Every risk comes with its fix on the same screen: what to do, who to see, what Alan covers. A threat without a doable action makes people tune out ([EPPM](https://en.wikipedia.org/wiki/Extended_parallel_process_model)).
- Frame actions as gains: "Hearing well keeps conversations easy", not "Untreated hearing loss raises your risk". The evidence for gain framing in prevention is real but small ([Gallagher & Updegraff 2012](https://pmc.ncbi.nlm.nih.gov/articles/PMC3397368)), so we use it without promising miracles.
- Lancet shares are population figures. Say "7 % of dementia cases are linked to hearing loss". Never "your risk", never a personal percentage, never "45 % of dementia is preventable" (see `docs/FACTS.md`, section 1).
- Studies are observational: "associated with", "linked to". Only ACHIEVE is a trial.
- Hearing aids carry a stigma that delays them by years. Talk about conversations, dinners and staying sharp, not about deafness. Don't sell them as "invisible".
- Person-centred dementia words: "a person living with dementia". Never "sufferer", "victim", "senile" or "demented" ([Alzheimer Society of Canada](https://alzheimer.ca/en/take-action/become-dementia-friendly/using-person-centred-language)).

## What Lucide may claim

Lucide is a prevention check-up, not a medical device. Under the EU medical device rules, what we say the software is for decides what it is ([MDCG 2019-11](https://openregulatory.com/mdcg/mdcg-2019-11)).

- Use: check, look at, see which factors apply to you, know which doctor to see.
- Avoid: diagnose, detect, screen for, predict, treat, monitor, "your risk score", and "prevents dementia" said of the app.
- The doctor diagnoses. Lucide points to the doctor.
- No "X, not Y" lines and no disclaimer lines in the UI (decided with the user on 28 November 2026). Say what Lucide does, plainly: "Every result ends with the doctor to see."

## The humanizer checks that matter most for us

From the humanizer skill, the tells we see most in product copy:

- No "not X, but Y" ("It's not just a test, it's..."). State the point.
- No one-line closer that repeats the line before it, no row of fragments ("No app. No waiting.").
- No forced triads. Three items only when there are three things.
- No dashes (— or –) in copy. Use a full stop, a comma or a colon.
- No stock AI words: crucial, key, seamless, empower, unlock, journey, robust, elevate, delve, landscape, vibrant, showcase.
- No sales adjectives (stunning, groundbreaking, revolutionary). Say what the thing does.
- No emoji, no bold labels on every list item, sentence case in headings.

## Before you commit copy

1. Every figure is in `docs/FACTS.md`, every Alan service in `docs/ALAN.md`.
2. No personal risk percentage, no diagnosis verb.
3. Each result names the doctor to see and what Alan covers.
4. Sentences under 25 words, buttons of 2 or 3 words.
5. The humanizer pass is done.

## Disclaimers

None in the UI: no "not a diagnosis" or "not a medical device" lines. Decided with the user on 28 November 2026; say it out loud at the pitch if the jury asks.
