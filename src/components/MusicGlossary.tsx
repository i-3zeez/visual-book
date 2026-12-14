import Link from "next/link";
import { WorkPlayer } from "@/components/people/WorkPlayer";
import { CardFold } from "@/components/CardFold";
import { linkPeople } from "@/components/PeopleText";
import { commonsPage } from "@/lib/art";
import { commonsAudioSources } from "@/lib/commons-audio";
import { MAQAMAT, MAQAM_SOURCES, STEP_LABEL, TERM_GROUPS, TERM_SOURCES, type TermPlay } from "@/lib/music-glossary";
import { getPeopleMap } from "@/lib/people";
import { getPersonLinker } from "@/lib/person-links";
import { workTitle } from "@/lib/work-title";

/** يجد التسجيل في أعمال العلَم؛ يُفشل البناء إن تغيّر العنوان أو حُذف التسجيل */
async function resolvePlay(p: TermPlay) {
  const person = (await getPeopleMap()).get(p.person);
  const work = person?.works.find((w) => w.title === p.work);
  const au = work?.audio ?? work?.moreAudio?.[0];
  if (!person || !work || !au) throw new Error(`music-glossary: لا تسجيل لـ ${p.person} / ${p.work}`);
  return {
    key: `${p.person}:${p.work}`,
    title: `${workTitle(work)}${au.part ? `: ${au.part}` : ""}`,
    composer: person.name,
    href: `/people/${person.slug}#works`,
    sources: au.src ? [{ src: au.src, type: "audio/mpeg" }] : commonsAudioSources(au.commons!),
    credit: [au.performer, au.license].filter(Boolean).join(" · "),
    creditHref: au.commons ? commonsPage(au.commons) : undefined,
  };
}

function Sources({ items }: { items: { name: string; href: string }[] }) {
  return (
    <p className="mg-sources">
      المصادر:{" "}
      {items.map((s, i) => (
        <span key={s.href}>{i ? "، " : ""}<a href={s.href} target="_blank" rel="noopener noreferrer">{s.name}</a></span>
      ))}
    </p>
  );
}

export async function MusicTerms() {
  const linker = await getPersonLinker();
  const groups = await Promise.all(TERM_GROUPS.map(async (g) => ({
    ...g,
    terms: await Promise.all(g.terms.map(async (t) => ({ ...t, plays: await Promise.all((t.play ?? []).map(resolvePlay)) }))),
  })));
  return (
    <section id="terms" className="pp-hall mg-hall">
      <div className="pp-hall-head"><h2>المصطلحات</h2><span>معانيها وأمثلة عليها، مع تسجيلات تُسمع من هنا</span></div>
      <nav className="mg-groups pp-chips" aria-label="أبواب المصطلحات">
        {groups.map((g) => <a key={g.id} href={`#terms-${g.id}`} className="pp-chip">{g.name}</a>)}
      </nav>
      {groups.map((g) => (
        <div key={g.id} id={`terms-${g.id}`} className="mg-group">
          <h3 className="mg-group-title">{g.name}</h3>
          <div className="mg-grid">
            {g.terms.map((t) => {
              const seen = new Set<string>();
              return (
                <article key={t.id} id={`term-${t.id}`} className="mg-term">
                  <h3>{t.term} <span className="latin">{t.latin}</span></h3>
                  <p className="mg-meaning">{t.meaning}</p>
                  <details className="mg-fold">
                    <summary aria-hidden="true" tabIndex={-1} />
                    <p>{linkPeople(t.body, { linker, seen })}</p>
                    <div className="mg-label">أمثلة مشهورة</div>
                    <ul className="mg-examples">
                      {t.examples.map((e, i) => <li key={i}>{linkPeople(e, { linker, seen })}</li>)}
                    </ul>
                    {!!t.plays.length && (
                      <div className="mg-plays">
                        {t.plays.map((p) => (
                          <div key={p.key} className="mg-play">
                            <div className="mg-play-title"><Link href={p.href} className="mg-play-who">{p.composer}</Link>: {p.title}</div>
                            <WorkPlayer sources={p.sources} title={p.title} credit={p.credit} creditHref={p.creditHref} />
                          </div>
                        ))}
                      </div>
                    )}
                  </details>
                </article>
              );
            })}
          </div>
        </div>
      ))}
      <Sources items={TERM_SOURCES} />
      <CardFold />
    </section>
  );
}

export async function MaqamatSection() {
  const linker = await getPersonLinker();
  return (
    <section id="maqamat" className="pp-hall mg-hall">
      <div className="pp-hall-head"><h2>المقامات العربية</h2><span>بناؤها وطابعها وأمثلة عليها</span></div>
      <div className="mg-intro">
        <p>{linkPeople("المقام في الموسيقى العربية سلّم من النغمات له قرار يبدأ منه ويستقرّ عليه، وطريقة في السير بين نغماته، وطابع يعرفه السامع. وقد كتب فيه الفارابي في «كتاب الموسيقى الكبير»، ثم صفيّ الدين الأرموي في «كتاب الأدوار»، ووُحّدت أسماؤه وسلالمه الحديثة في مؤتمر الموسيقى العربية الأول بالقاهرة سنة 1932.", { linker })}</p>
        <dl className="mg-defs">
          <div><dt>الجنس</dt><dd>لبِنة المقام: مجموعة من ثلاث نغمات أو أربع أو خمس متتالية. والمقام جنسان أو أكثر متّصلة، ويُسمّى باسم جنسه الأول غالباً.</dd></div>
          <div><dt>القرار</dt><dd>النغمة التي يبدأ منها المقام وينتهي إليها، ويقابله «الجواب» وهو النغمة نفسها أعلى بديوان.</dd></div>
          <div><dt>الغمّاز</dt><dd>النغمة التي يبدأ منها الجنس الثاني، وهي أهمّ نغمة بعد القرار، يرتكز عليها اللحن في وسطه.</dd></div>
          <div><dt>ربع التون</dt><dd>ما يميّز الموسيقى العربية عن الغربية: أبعاد قدرها ثلاثة أرباع التون، تقع بين نصف التون والتون الكامل، وتُكتب بعلامة «نصف بيمول» (½♭) أي أخفض من النغمة الطبيعية بربع تون.</dd></div>
        </dl>
        <p className="mg-legend">الأرقام بين النغمات أبعادٌ بالتون: ١ تون كامل، ¾ ثلاثة أرباع تون، ½ نصف تون، ١½ تون ونصف. والأمثلة الحديثة تُذكر بأسمائها فقط، فهي محفوظة الحقوق.</p>
      </div>
      <div className="mg-grid">
        {MAQAMAT.map((m) => {
          const seen = new Set<string>();
          return (
            <article key={m.id} id={`maqam-${m.id}`} className="mg-term mq-card">
              <h3>{`مقام ${m.name.replace(/^ال/, "")}`} <span className="mq-tonic">{`القرار: ${m.tonic}`}</span></h3>
              <ol className="mq-scale" data-i18n-scope="note" aria-label={`سلّم مقام ${m.name}`}>
                {m.notes.map(([n, acc], i) => (
                  <li key={i}>
                    <span className="mq-note">{n}{acc && <sup>{acc}</sup>}</span>
                    {i < m.steps.length && <span className="mq-step" aria-label={`بُعد ${STEP_LABEL[m.steps[i]]} تون`}>{STEP_LABEL[m.steps[i]]}</span>}
                  </li>
                ))}
              </ol>
              <details className="mg-fold">
                <summary aria-hidden="true" tabIndex={-1} />
                <p><strong>البناء: </strong>{m.ajnas}</p>
                <p><strong>الطابع: </strong>{m.character}</p>
                <div className="mg-label">أمثلة مشهورة</div>
                <ul className="mg-examples">
                  {m.examples.map((e, i) => <li key={i}>{linkPeople(e, { linker, seen })}</li>)}
                </ul>
                <a className="mg-more" href={m.source} target="_blank" rel="noopener noreferrer">المقام في «عالم المقامات»</a>
              </details>
            </article>
          );
        })}
      </div>
      <Sources items={MAQAM_SOURCES} />
    </section>
  );
}
